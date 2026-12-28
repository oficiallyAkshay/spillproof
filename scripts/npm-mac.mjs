// The `npm-mac` step of ci, on a Mac runner: a clean machine takes the package from npm (not from the checkout), builds a private
// list from the words of its own clones, and a push with one made-up leak is refused before it leaves the machine.
//   node scripts/npm-mac.mjs [--version <x.y.z>] [--wait-minutes <n>] [--tarball <file>] [--no-hook]
// Without --tarball the package is `spillproof@<version>` from the npm registry (by default the newest version npm holds, so a release that has not published yet never fails this step; with --version, after a wait
// of up to --wait-minutes, default 15, for the registry to hold it), and its provenance record must exist. --tarball is for the tests
// only: it installs a file in place of the registry. --no-hook skips the hook install, so the step must fail (a test of the step itself).
// Every line it prints starts with `npm-mac: ` (`npm-linux: ` when started by npm-linux.mjs); the last one is PASS or FAIL. Nothing prints a matched word.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { newestPublished } from './release-due.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf(name); return i < 0 ? null : argv[i + 1]; };
const tarball = opt('--tarball');
// The release workflow runs beside this job on a push to main, so the version of this commit may not be on npm yet. By default the job
// tests the newest version that npm holds; a failed read of the registry, or no version on it, still fails the step.
// --version names one version, and then the job waits up to --wait-minutes (default 15) for the registry to hold it.
const waitMinutes = Number(opt('--wait-minutes') ?? (opt('--version') ? 15 : 0));
// npm-linux.mjs runs this same file under its own name, so the Linux step prints its own lines.
const name = opt('--name') || 'npm-mac';
const say = (t) => console.log(`${name}: ${t}`);
const fail = (t) => { say(t); say('FAIL'); process.exit(1); };

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), `${name}-`));
const home = path.join(scratch, 'home'); fs.mkdirSync(path.join(home, '.spillproof'), { recursive: true });
const prefix = path.join(scratch, 'prefix');
const npmEnv = { PATH: process.env.PATH, HOME: home, npm_config_cache: path.join(scratch, 'cache'), npm_config_update_notifier: 'false', npm_config_audit: 'false', npm_config_fund: 'false' };
const npm = (args, cwd = scratch) => spawnSync('npm', args, { cwd, encoding: 'utf8', env: npmEnv });
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// 1. The package from npm, with its provenance record.
let spec = tarball;
let version = opt('--version') || '0.0.0';
if (!spec) {
  if (!opt('--version')) {
    const all = npm(['view', 'spillproof', 'versions', '--json']);
    let list = null;
    try { list = JSON.parse(all.stdout); } catch { /* handled below */ }
    if (typeof list === 'string') list = [list];
    version = all.status === 0 && Array.isArray(list) ? newestPublished(list) : null;
    if (!version) fail('could not read a published version from the npm registry');
  }
  spec = `spillproof@${version}`;
  const until = Date.now() + waitMinutes * 60000;
  let seen = false;
  for (;;) {
    const v = npm(['view', spec, 'version']);
    if (v.status === 0 && v.stdout.trim() === version) { seen = true; break; }
    if (Date.now() > until) break;
    sleep(20000);
  }
  if (!seen) fail(`${spec} is not on the npm registry`);
  const att = npm(['view', spec, 'dist.attestations', '--json']);
  if (att.status !== 0 || !/provenance/i.test(att.stdout)) fail(`${spec} has no provenance record on the npm registry`);
  say('provenance record found');
}
const inst = npm(['install', '--global', '--prefix', prefix, '--ignore-scripts', ...(tarball ? ['--offline'] : []), spec]);
if (inst.status !== 0) fail('the install from npm failed');
const installed = JSON.parse(fs.readFileSync(path.join(prefix, 'lib', 'node_modules', 'spillproof', 'package.json'), 'utf8'));
if (!tarball && installed.version !== version) fail(`installed version ${installed.version}, wanted ${version}`);
say(`installed spillproof (${installed.version})`);

// 2. The private list: the words of the folders, remotes and authors of the machine's own clones. Made-up clones stand in for them.
const git = (cwd, args, env = {}) => {
  const r = spawnSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8',
    env: { PATH: `${path.join(prefix, 'bin')}${path.delimiter}${process.env.PATH}`, HOME: home, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'Ondine Marlowe', GIT_AUTHOR_EMAIL: 'ondine.marlowe@quillfeather.example', GIT_COMMITTER_NAME: 'Ondine Marlowe', GIT_COMMITTER_EMAIL: 'ondine.marlowe@quillfeather.example', ...env } });
  return r;
};
const clones = path.join(scratch, 'code');
fs.cpSync(path.join(ROOT, 'fixtures', 'stranger', 'clones'), clones, { recursive: true });
const app = path.join(clones, 'quillfeather-vexbridge');
for (const a of [['init', '-q', '-b', 'main'], ['add', '-A'], ['commit', '-q', '-m', 'start'], ['remote', 'add', 'origin', 'git@git.quillfeather.example:quillfeather/vexbridge.git']]) {
  if (git(app, a).status !== 0) fail('a clone could not be made');
}
const words = new Set();
const tokens = (t) => String(t).toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 5 && !['example', 'origin', 'notes'].includes(w));
const cloneDirs = fs.readdirSync(clones).filter((d) => fs.statSync(path.join(clones, d)).isDirectory());
for (const d of cloneDirs) {
  tokens(d).forEach((w) => words.add(w));
  const dir = path.join(clones, d);
  if (!fs.existsSync(path.join(dir, '.git'))) continue;
  tokens(git(dir, ['remote', 'get-url', 'origin']).stdout).forEach((w) => words.add(w));
  tokens(git(dir, ['log', '-1', '--format=%an']).stdout).forEach((w) => words.add(w));
}
if (words.size < 3) fail('the clones gave too few words');
const listFile = path.join(home, '.spillproof', 'private.txt');
fs.writeFileSync(listFile, `${[...words].join('\n')}\n`);
say(`private list built from ${cloneDirs.length} clones (${words.size} words)`);

// 3. A repository with the hook: a clean push goes through, a push with one made-up leak is refused and nothing reaches the remote.
const rowan = { GIT_AUTHOR_NAME: 'Rowan Vale', GIT_AUTHOR_EMAIL: 'rowan-vale@users.noreply.github.com', GIT_COMMITTER_NAME: 'Rowan Vale', GIT_COMMITTER_EMAIL: 'rowan-vale@users.noreply.github.com' };
const env = { ...rowan, SPILLPROOF_PRIVATE_LIST_COMMAND: `cat '${listFile}'`, SPILLPROOF_NO_ACTIVITY: '1', GIT_CONFIG_NOSYSTEM: '1' };
const remote = path.join(scratch, 'remote.git');
const repo = path.join(scratch, 'tidepool');
fs.mkdirSync(repo);
const must = (r, what) => { if (r.status !== 0) fail(`${what} failed`); return r; };
must(git(scratch, ['init', '-q', '--bare', '-b', 'main', remote], env), 'the remote');
must(git(repo, ['init', '-q', '-b', 'main'], env), 'the repository');
fs.writeFileSync(path.join(repo, 'README.md'), '# tidepool\n\nA small tide table.\n');
must(git(repo, ['add', '-A'], env), 'add'); must(git(repo, ['commit', '-q', '-m', 'first'], env), 'commit');
must(git(repo, ['remote', 'add', 'origin', remote], env), 'remote add');
if (!argv.includes('--no-hook')) {
  const hook = spawnSync(path.join(prefix, 'bin', 'spillproof'), ['--install-hook'], { cwd: repo, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: home, ...env } });
  if (hook.status !== 0) fail('the hook could not be installed');
}
const hookEnv = { PATH: `${path.join(prefix, 'bin')}${path.delimiter}${process.env.PATH}`, HOME: home, ...env };
const push = () => spawnSync('git', ['push', '-q', 'origin', 'main'], { cwd: repo, encoding: 'utf8', env: hookEnv });
const clean = push();
if (clean.status !== 0) fail(`the clean push was refused: ${clean.stderr.trim().split('\n').slice(0, 3).join(' / ')}`);
say('clean push went through');
const first = git(repo, ['rev-parse', 'HEAD']).stdout.trim();
const leakWord = [...words][0];
fs.writeFileSync(path.join(repo, 'NOTES.md'), `The ${leakWord} codename is mentioned here.\n`);
must(git(repo, ['add', '-A'], env), 'add'); must(git(repo, ['commit', '-q', '-m', 'notes', '--no-verify'], env), 'commit');
const refused = push();
if (refused.status === 0) fail('the push with a made-up leak went through');
if (!/spillproof pre-push: refused: private-word x1/.test(refused.stderr)) fail('the push was stopped, but not by the private-word rule');
if (refused.stderr.includes(leakWord)) fail('the refusal printed the matched word');
const onRemote = git(remote, ['rev-parse', 'refs/heads/main']).stdout.trim();
if (onRemote !== first) fail('the leak reached the remote');
say('push with a made-up leak refused (rule private-word, nothing reached the remote)');
say('PASS');
