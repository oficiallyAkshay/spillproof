// A stranger's setup, made only through the README's quick start: the packed package installed in a clean folder,
// a word list built from the stranger's own clones (fixtures/stranger/clones), and a scan of their repository
// (fixtures/stranger/repo, with three leaks laid over it that test/plants.mjs puts together while the test runs). Every name is made up.
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, STRANGER_LEAKS } from './helpers.mjs';

const FIX = path.join(ROOT, 'fixtures', 'stranger');
const OWNER = { name: 'Ondine Marlowe', email: 'ondine.marlowe@quillfeather.example' };
const STRANGER = { name: 'Rowan Vale', email: 'rowan-vale@users.noreply.github.com' };
const PLANTED = ['private-ip src/mirrors.js:3', 'private-path src/index.js:4', 'private-word README.md:5'];
// A committed leak is reported in the tree and again in the commit that added it (history:<sha8>:<file>).
const asTree = (lines) => [...new Set(lines.map((l) => l.replace(/ history:[0-9a-f]{8}:/, ' ')))].sort();
// Words of the clones that the list must catch, and that must never appear in the list file as plain text.
const CLONE_WORDS = ['quillfeather', 'vexbridge', 'harrowgate', 'ondine', 'marlowe'];

const git = (cwd, args, id = STRANGER, env = {}) => {
  const r = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: id.name, GIT_AUTHOR_EMAIL: id.email, GIT_COMMITTER_NAME: id.name, GIT_COMMITTER_EMAIL: id.email, ...env } });
  assert.equal(r.status, 0, `git ${args[0]}: ${r.stderr}`);
  return r.stdout;
};
// npm with its cache, logs and settings in a throwaway folder: no network is needed, the package has no dependencies.
const npm = (cwd, args, scratch) => spawnSync('npm', args, { cwd, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: scratch,
  npm_config_cache: path.join(scratch, 'cache'), npm_config_update_notifier: 'false', npm_config_audit: 'false', npm_config_fund: 'false',
  npm_config_userconfig: path.join(scratch, 'npmrc'), npm_config_globalconfig: path.join(scratch, 'npmrc-global') } });

// The three steps of the README's "In action" section, in order, as commands. Step 1 says the install in words
// (readmerlin keeps install commands out of a README); steps 2 and 3 end with the command itself.
export function quickStart() {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const m = /^## In action\n\n[^\n]*\n\n1\. ([^\n]*)\n2\. ([^\n]*)\n3\. ([^\n]*)\n/m.exec(readme);
  assert.ok(m, 'the README has an In action section with three numbered steps');
  assert.equal(m[1], 'Install the spillproof package from npm, globally.');
  const command = (step) => { const c = /`([^`]+)`$/.exec(step); assert.ok(c, `step ends with its command: ${step}`); return c[1]; };
  return ['npm install --global spillproof', command(m[2]), command(m[3])];
}
// The result block of the README's "In action" section: the finding lines and the verdict, with each commit's short sha masked.
const mask = (l) => l.replace(/history:[0-9a-f]{8}:/, 'history:<sha>:');
function readmeResult() {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const m = /^## In action\n[^]*?```text\n([^]*?)```/m.exec(readme);
  assert.ok(m, 'the In action section has a result block');
  return m[1].trim().split('\n').map(mask);
}

let S; // the stranger's machine: { home, prefix, bin, clones, repo, env }
before(() => {
  const scratch = mk('stranger-');
  const [install, build] = quickStart();
  // Step 1, install: the README names the package; here the package is the tarball packed from this checkout.
  assert.match(install, /^npm install --global spillproof$/);
  const packed = npm(ROOT, ['pack', '--json', '--ignore-scripts', '--pack-destination', scratch], scratch);
  assert.equal(packed.status, 0, packed.stderr);
  const tgz = path.join(scratch, JSON.parse(packed.stdout)[0].filename);
  const prefix = path.join(scratch, 'prefix');
  const inst = npm(scratch, [...install.split(' ').slice(1, -1), '--prefix', prefix, '--offline', '--ignore-scripts', tgz], scratch);
  assert.equal(inst.status, 0, inst.stderr);
  const home = path.join(scratch, 'home'); fs.mkdirSync(home);
  const env = { PATH: `${path.join(prefix, 'bin')}${path.delimiter}${process.env.PATH}`, HOME: home };
  // The stranger's own clones: one git clone with a made-up author and remote, one plain folder.
  const clones = path.join(scratch, 'code'); fs.cpSync(path.join(FIX, 'clones'), clones, { recursive: true });
  const app = path.join(clones, 'quillfeather-vexbridge');
  git(app, ['init', '-q', '-b', 'main'], OWNER); git(app, ['add', '-A'], OWNER); git(app, ['commit', '-q', '-m', 'start'], OWNER);
  git(app, ['remote', 'add', 'origin', 'git@git.quillfeather.example:quillfeather/vexbridge.git'], OWNER);
  // Their public repository with the three planted leaks.
  const repo = path.join(scratch, 'tidepool');
  fs.cpSync(path.join(FIX, 'repo'), repo, { recursive: true }); fs.cpSync(STRANGER_LEAKS, repo, { recursive: true });
  git(repo, ['init', '-q', '-b', 'main']); git(repo, ['add', '-A']); git(repo, ['commit', '-q', '-m', 'first']);
  S = { scratch, home, prefix, clones, repo, env, build };
});

// Runs a quick-start command line (its first word is the installed command) with the stranger's settings.
const run = (line, cwd, extra = []) => {
  const [cmd, ...args] = line.split(' ');
  return spawnSync(path.join(S.prefix, 'bin', cmd), [...args, ...extra], { cwd, env: S.env, encoding: 'utf8' });
};
// Step 2 names the stranger's own folders: the README's example folders become the fixture clones.
const buildLine = () => `${S.build.split(' ')[0]} ${['quillfeather-vexbridge', 'harrowgate-notes'].map((c) => path.join(S.clones, c)).join(' ')}`;
const removeLeaks = () => { fs.cpSync(path.join(FIX, 'repo'), S.repo, { recursive: true }); git(S.repo, ['add', '-A']); git(S.repo, ['commit', '-q', '--amend', '-m', 'first']); };

test('quick start: the packed package, a list from the stranger\'s clones and a scan find the three planted leaks, then pass once they are removed', () => {
  const [, , scan] = quickStart();
  assert.equal(quickStart().length, 3, 'the quick start is three commands');
  const built = run(buildLine(), S.scratch);
  assert.equal(built.status, 0, built.stderr);
  assert.match(built.stdout.trim(), /^wordlist written: count=\d+ files=\d+$/);
  const bad = run(scan, S.repo);
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
  assert.deepEqual(bad.stdout.trim().split('\n').filter((l) => !l.startsWith('note: ')).map(mask), readmeResult(), 'the README shows this scan\'s output');
  assert.deepEqual(asTree(bad.stdout.split('\n').filter((l) => /^[a-z-]+ \S+:\d+$/.test(l))), PLANTED);
  const badJson = JSON.parse(run(scan, S.repo, ['--json']).stdout);
  assert.equal(badJson.pass, false);
  const found = badJson.findings.map((f) => `${f.rule} ${f.file}:${f.line}`);
  assert.deepEqual(found.filter((f) => !f.includes('history:')).sort(), PLANTED);
  assert.deepEqual(asTree(found), PLANTED);
  removeLeaks();
  const good = JSON.parse(run(scan, S.repo, ['--json']).stdout);
  assert.equal(good.pass, true, JSON.stringify(good));
  assert.deepEqual(good.findings, []);
});

test('the word list file holds salted hashes only: no word of the clones appears in it', () => {
  const built = run(buildLine(), S.scratch);
  assert.equal(built.status, 0, built.stderr);
  for (const w of CLONE_WORDS) assert.ok(!built.stdout.toLowerCase().includes(w), 'the build prints no word');
  const text = fs.readFileSync(path.join(S.home, '.spillproof', 'wordlist.hashes'), 'utf8');
  const lines = text.trim().split('\n');
  assert.equal(lines[0], '# spillproof wordlist v2');
  assert.match(lines[1], /^salt=[0-9a-f]{32}$/);
  assert.match(lines[2], /^count=\d+$/);
  for (const l of lines.slice(3)) assert.match(l, /^[0-9a-f]{64}$/);
  for (const w of CLONE_WORDS) assert.ok(!text.toLowerCase().includes(w), 'no plain word in the list file');
  assert.equal(fs.statSync(path.join(S.home, '.spillproof', 'wordlist.hashes')).mode & 0o777, 0o600);
});

test('pre-push hook: one command installs it; a push with a finding is refused with the rule and a count, a clean push goes through', () => {
  assert.equal(run(buildLine(), S.scratch).status, 0);
  const dir = path.join(S.scratch, 'pushed'); fs.cpSync(path.join(FIX, 'repo'), dir, { recursive: true });
  const remote = path.join(S.scratch, 'remote.git');
  git(S.scratch, ['init', '-q', '--bare', remote]);
  git(dir, ['init', '-q', '-b', 'main']); git(dir, ['add', '-A']); git(dir, ['commit', '-q', '-m', 'first']); git(dir, ['remote', 'add', 'origin', remote]);
  const inst = run('spillproof --install-hook', dir);
  assert.equal(inst.status, 0, inst.stderr);
  assert.match(inst.stdout, /pre-push hook installed/);
  // git runs the installed hook: hooks are on here, unlike the other git calls of this file.
  const push = () => spawnSync('git', ['push', '-q', 'origin', 'main'], { cwd: dir, encoding: 'utf8', env: { ...S.env, GIT_CONFIG_NOSYSTEM: '1' } });
  fs.cpSync(STRANGER_LEAKS, dir, { recursive: true }); git(dir, ['add', '-A']); git(dir, ['commit', '-q', '-m', 'leaks']);
  const refused = push();
  assert.notEqual(refused.status, 0, 'a push with a finding is refused');
  for (const p of PLANTED) assert.ok(refused.stderr.includes(`spillproof pre-push: refused: ${p.split(' ')[0]} x1`), `${p}\n${refused.stderr}`);
  for (const p of PLANTED) assert.ok(!refused.stderr.includes(p.split(' ')[1].split(':')[0]), 'a refusal names no file');
  assert.ok(!refused.stderr.includes('tessaly') && !refused.stderr.includes('10.42.'), 'the matched text is never printed');
  assert.equal(spawnSync('git', ['rev-parse', '--verify', '-q', 'refs/heads/main'], { cwd: remote, encoding: 'utf8' }).status, 1, 'nothing reached the remote');
  // Drop the commit with the leaks, then the push goes through.
  git(dir, ['reset', '-q', '--hard', 'HEAD~1']);
  const ok = push();
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stderr, /spillproof pre-push: \d+ new commits? scanned, clean/);
  // A pre-push hook that is not spillproof's is never replaced.
  const other = path.join(S.scratch, 'other'); fs.mkdirSync(other); git(other, ['init', '-q']);
  fs.writeFileSync(path.join(other, '.git', 'hooks', 'pre-push'), '#!/bin/sh\nexit 0\n');
  const kept = run('spillproof --install-hook', other);
  assert.equal(kept.status, 2);
  assert.equal(fs.readFileSync(path.join(other, '.git', 'hooks', 'pre-push'), 'utf8'), '#!/bin/sh\nexit 0\n');
});

test('ci: the guide\'s GitHub Actions example pins every action to a commit, and the repository\'s own ci runs it on the fixture', () => {
  const guide = fs.readFileSync(path.join(ROOT, 'docs', 'guide.md'), 'utf8');
  const example = /```yaml\n([^]*?)```/.exec(guide)[1];
  const ci = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  const uses = (t) => [...t.matchAll(/uses: (\S+)/g)].map((m) => m[1]);
  assert.ok(uses(example).length >= 2);
  // The bot bumps the shas in the workflows only, so the guide is matched on the action, never on its sha.
  const action = (u) => u.split('@')[0];
  for (const u of uses(example)) {
    assert.match(u, /@[0-9a-f]{40}$/, `${u} is pinned to a commit`);
    assert.ok(uses(ci).map(action).includes(action(u)), `${u}: the repository's ci uses the same action`);
  }
  assert.match(example, /^\s+- run: spillproof \. --allow-no-wordlist$/m);
  const job = /^ {2}example:\n([^]*?)(?=^ {2}\S)/m.exec(ci);
  assert.ok(job, 'ci has an example job');
  assert.match(job[1], /fixtures\/stranger\/repo/);
  assert.match(job[1], /run: spillproof \. --allow-no-wordlist$/m);
  assert.match(ci, /needs: \[test, example, refuses\]/);
  // The gitleaks install step is the same in the example and in ci (one version, one checksum).
  const sum = (t) => /([0-9a-f]{64}) {2}/.exec(t)[1];
  assert.equal(sum(example), sum(job[1]));
});

test('the guide states the three limits', () => {
  const guide = fs.readFileSync(path.join(ROOT, 'docs', 'guide.md'), 'utf8');
  const limits = /^## Limits\n([^]*?)(?=^## |$(?![^]))/m.exec(guide)[1];
  assert.match(limits, /in none of the folders/);
  assert.match(limits, /without any list/);
  assert.match(limits, /never rewrites/);
});
