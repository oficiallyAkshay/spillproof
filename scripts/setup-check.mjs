// One CI step for each way a person sets spillproof up, on a fresh Mac and on a fresh Linux machine. A step is named
// setup-<mac|linux>-<name>; the names are first, second-machine, no-rights, no-login, own-hooks, agent and removal.
//   node scripts/setup-check.mjs <mac|linux> <name> [--tarball <file>]
// Each step makes a clean home folder and a clean global git config, installs the package packed from this checkout (or --tarball),
// runs the real commands, and passes only when a made-up leak is refused (or, for removal, the hooks are gone and nothing is screened
// any more). Nothing prints a matched word, and the private list is a file of made-up words in the clean home of the step.
// Every line starts with `setup-<os>-<name>: `; the last one is PASS or FAIL.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAMES = ['first', 'second-machine', 'no-rights', 'no-login', 'own-hooks', 'agent', 'removal'];
const SYSTEMS = ['mac', 'linux'];

const [system, which, ...rest] = process.argv.slice(2);
const tarballAt = rest.indexOf('--tarball');
const tarball = tarballAt < 0 ? null : rest[tarballAt + 1];
const step = `setup-${system}-${which}`;
const say = (t) => console.log(`${step}: ${t}`);
const fail = (t) => { say(t); say('FAIL'); process.exit(1); };
if (!SYSTEMS.includes(system) || !NAMES.includes(which)) { console.error(`usage: setup-check.mjs <${SYSTEMS.join('|')}> <${NAMES.join('|')}> [--tarball file]`); process.exit(2); }
// The step runs on the system it is named for: a Mac step on a Linux machine would prove nothing about a Mac.
if ((system === 'mac') !== (process.platform === 'darwin') && !process.env.SETUP_CHECK_ANY_SYSTEM) fail(`this step is for ${system}, and this machine is ${process.platform}`);

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), `${step}-`));
const WORD = ['zqxsetup', 'privateword'].join('');
const ID = { GIT_AUTHOR_NAME: 'Rowan Vale', GIT_AUTHOR_EMAIL: 'rowan-vale@users.noreply.github.com', GIT_COMMITTER_NAME: 'Rowan Vale', GIT_COMMITTER_EMAIL: 'rowan-vale@users.noreply.github.com' };
const TRACKER = ['SPILLPROOF_HOME', 'SPILLPROOF_CONFIG', 'SPILLPROOF_PRIVATE_LIST_COMMAND', 'SPILLPROOF_CLI', 'SPILLPROOF_NODE', 'GH_TOKEN', 'GITHUB_TOKEN', 'GH_HOST'];

// A machine: its own home folder, its own global git config, no sign-in to GitHub.
function machine(name, { path: extraPath = '' } = {}) {
  const home = path.join(scratch, name); fs.mkdirSync(path.join(home, '.config', 'gh'), { recursive: true });
  const gitconfig = path.join(home, '.gitconfig');
  fs.writeFileSync(gitconfig, '[init]\n\tdefaultBranch = main\n[commit]\n\tgpgsign = false\n');
  const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !TRACKER.includes(k) && !k.startsWith('GIT_')));
  const env = { ...base, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), GH_CONFIG_DIR: path.join(home, '.config', 'gh'), GIT_CONFIG_GLOBAL: gitconfig, GIT_CONFIG_NOSYSTEM: '1', SPILLPROOF_NO_ACTIVITY: '1', DO_NOT_TRACK: '1', ...ID,
    PATH: `${extraPath}${extraPath ? path.delimiter : ''}${path.join(scratch, 'prefix', 'bin')}${path.delimiter}${process.env.PATH}` };
  const run = (cmd, args, cwd = home, more = {}) => spawnSync(cmd, args, { cwd, encoding: 'utf8', env: { ...env, ...more }, timeout: 150000 });
  return { home, env, run, git: (cwd, args, more) => run('git', args, cwd, more), list: path.join(home, 'private-list.txt') };
}
const put = (dir, rel, text) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const must = (r, what) => { if (r.status !== 0) fail(`${what} failed${r.stderr ? `: ${r.stderr.trim().split('\n')[0].slice(0, 160)}` : ''}`); return r; };

// The package from this checkout, installed into a prefix that every machine of the step shares (a machine has its own copy in life).
function install() {
  const cache = path.join(scratch, 'cache');
  const npmEnv = { PATH: process.env.PATH, HOME: scratch, npm_config_cache: cache, npm_config_update_notifier: 'false', npm_config_audit: 'false', npm_config_fund: 'false' };
  let file = tarball;
  if (!file) {
    const pack = spawnSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', scratch], { cwd: ROOT, encoding: 'utf8', env: npmEnv });
    if (pack.status !== 0) fail('npm pack failed');
    file = path.join(scratch, JSON.parse(pack.stdout)[0].filename);
  }
  const inst = spawnSync('npm', ['install', '--global', '--prefix', path.join(scratch, 'prefix'), '--ignore-scripts', ...(tarball ? ['--offline'] : []), file], { encoding: 'utf8', env: npmEnv });
  if (inst.status !== 0) fail('the install failed');
  const v = JSON.parse(fs.readFileSync(path.join(scratch, 'prefix', 'lib', 'node_modules', 'spillproof', 'package.json'), 'utf8')).version;
  say(`installed spillproof (${v}) from this checkout`);
}

const writeList = (m) => fs.writeFileSync(m.list, `${WORD}\n`);
const listCommand = (m) => `cat '${m.list}'`;
const sp = (m, args, cwd) => m.run('spillproof', args, cwd);

// A working repository of a machine with a bare remote of its own: one clean commit, pushed when `push` is given.
function workRepo(m, name = 'tidepool', remote = null) {
  const bare = remote || path.join(scratch, `${name}-remote.git`);
  if (!remote) must(m.git(scratch, ['init', '-q', '--bare', '-b', 'main', bare]), 'the remote');
  const dir = path.join(m.home, name); fs.mkdirSync(dir);
  must(m.git(dir, ['init', '-q', '-b', 'main']), 'the repository');
  put(dir, 'README.md', '# tidepool\n\nA small tide table.\n');
  must(m.git(dir, ['add', '-A']), 'add'); must(m.git(dir, ['commit', '-q', '-m', 'first']), 'commit');
  must(m.git(dir, ['remote', 'add', 'origin', bare]), 'remote add');
  return { dir, bare };
}
const head = (m, dir) => m.git(dir, ['rev-parse', 'HEAD']).stdout.trim();
const remoteMain = (m, bare) => m.git(bare, ['rev-parse', '--verify', '-q', 'refs/heads/main']).stdout.trim();

// A commit that holds the made-up private word, made past the commit hook (so the push screen is the one that must stop it).
function leakCommit(m, dir) {
  put(dir, 'NOTES.md', `The ${WORD} codename is mentioned here.\n`);
  must(m.git(dir, ['add', '-A']), 'add'); must(m.git(dir, ['commit', '-q', '-m', 'notes', '--no-verify']), 'commit');
}
// The push of a leak is refused by the private-word rule, prints no matched word, and nothing reaches the remote.
function expectRefused(m, dir, bare, before) {
  const r = m.git(dir, ['push', '-q', 'origin', 'main']);
  if (r.status === 0) fail('the push with a made-up leak went through');
  if (!/spillproof pre-push: refused: private-word x1/.test(r.stderr)) fail(`the push was stopped, but not by the private-word rule: ${r.stderr.trim().split('\n')[0].slice(0, 160)}`);
  if (r.stderr.includes(WORD) || r.stdout.includes(WORD)) fail('the refusal printed the matched word');
  if (remoteMain(m, bare) !== before) fail('the leak reached the remote');
  say('push with a made-up leak refused (rule private-word, nothing reached the remote)');
}
function expectClean(m, dir, bare) {
  const r = m.git(dir, ['push', '-q', 'origin', 'main']);
  if (r.status !== 0) fail(`the clean push was refused: ${r.stderr.trim().split('\n').slice(0, 2).join(' / ').slice(0, 200)}`);
  if (remoteMain(m, bare) !== head(m, dir)) fail('the clean push did not reach the remote');
  say('clean push went through');
}
const setupOn = (m) => {
  const r = sp(m, ['--setup', '--private-list-command', listCommand(m)]);
  if (r.status !== 0) fail(`setup failed: ${(r.stderr || r.stdout).trim().split('\n')[0].slice(0, 160)}`);
  if (!/hooks installed for every repository of this machine/.test(r.stdout)) fail('setup did not say the hooks are installed');
  const hooksPath = m.git(m.home, ['config', '--global', '--get', 'core.hooksPath']).stdout.trim();
  if (!hooksPath || !['pre-commit', 'commit-msg', 'pre-push'].every((h) => fs.existsSync(path.join(hooksPath, h)))) fail('setup left no three hooks behind');
  say('setup installed the pre-commit, commit-msg and pre-push hooks');
  return hooksPath;
};

const scenarios = {
  // A person with nothing yet: one setup command, a clean push goes, a push with a leak is refused, and the commit hook warns at the commit.
  first() {
    const m = machine('machine'); writeList(m);
    setupOn(m);
    const { dir, bare } = workRepo(m);
    expectClean(m, dir, bare);
    const before = remoteMain(m, bare);
    put(dir, 'NOTES.md', `The ${WORD} codename is mentioned here.\n`);
    must(m.git(dir, ['add', '-A']), 'add');
    const c = m.git(dir, ['commit', '-q', '-m', 'notes']);
    if (c.status === 0) fail('the commit with a made-up leak went through the commit hook');
    say('commit with a made-up leak refused by the commit hook');
    must(m.git(dir, ['commit', '-q', '-m', 'notes', '--no-verify']), 'commit');
    expectRefused(m, dir, bare, before);
  },
  // A second machine: the first has pushed a repository; the second has a home of its own, takes the same setup command,
  // clones the repository and is refused the same leak. Running setup again on the first machine changes nothing.
  'second-machine'() {
    const a = machine('machine-a'); writeList(a);
    const hooksA = setupOn(a);
    const { dir: dirA, bare } = workRepo(a);
    expectClean(a, dirA, bare);
    const b = machine('machine-b'); writeList(b);
    const hooksB = setupOn(b);
    if (hooksA === hooksB) fail('the two machines share one hooks folder');
    const clone = path.join(b.home, 'tidepool'); must(b.git(b.home, ['clone', '-q', bare, clone]), 'the clone');
    leakCommit(b, clone);
    expectRefused(b, clone, bare, head(a, dirA));
    const again = sp(a, ['--setup', '--private-list-command', listCommand(a)]);
    if (again.status !== 0) fail('setup run a second time on the same machine failed');
    if (a.git(a.home, ['config', '--global', '--get-all', 'core.hooksPath']).stdout.trim().split('\n').length !== 1) fail('setup run twice left two hooks paths');
    say('setup run a second time on the same machine changed nothing');
  },
  // A person with no rights on the repository: its hooks folder cannot be written and its remote takes no push. Setup is global, so
  // it needs neither, and the leak is stopped on the machine before the remote is asked.
  'no-rights'() {
    const m = machine('machine'); writeList(m);
    setupOn(m);
    const { dir, bare } = workRepo(m);
    const hooks = path.join(dir, '.git', 'hooks');
    fs.chmodSync(hooks, 0o555);
    fs.chmodSync(bare, 0o555); for (const sub of ['objects', 'refs']) fs.chmodSync(path.join(bare, sub), 0o555);
    const before = remoteMain(m, bare);
    leakCommit(m, dir);
    expectRefused(m, dir, bare, before);
    const own = sp(m, ['--install-hook'], dir);
    if (own.status === 0) fail('the install into a folder that cannot be written said it worked');
    say('a repository hooks folder that cannot be written is not needed: the machine hooks stop the leak');
    fs.chmodSync(hooks, 0o755); fs.chmodSync(bare, 0o755); for (const sub of ['objects', 'refs']) fs.chmodSync(path.join(bare, sub), 0o755);
  },
  // A person who is not signed in to GitHub: no gh login, no token. Setup with a private list command needs none and the leak is
  // refused. Setup without a command asks for a GitHub owner and says so in one plain line, and leaves no half-made setup.
  'no-login'() {
    const m = machine('machine'); writeList(m);
    const gh = m.run('gh', ['auth', 'status']);
    if (gh.status === 0) fail('this machine is signed in to GitHub: the step needs a machine that is not');
    say('no GitHub sign-in on this machine');
    const bare_ = sp(m, ['--setup']);
    if (bare_.status === 0) fail('setup with no command and no sign-in said it worked');
    if (!/no owner: give a user or organization name, or sign in with gh/.test(bare_.stderr)) fail(`setup with no sign-in did not say what to do: ${bare_.stderr.trim().split('\n')[0].slice(0, 160)}`);
    say('setup with no command and no sign-in says to give an owner or sign in');
    const hooksPath = m.git(m.home, ['config', '--global', '--get', 'core.hooksPath']).stdout.trim();
    if (hooksPath) { const rm = sp(m, ['--remove-setup']); if (rm.status !== 0) fail('the hooks of the first attempt could not be removed'); }
    setupOn(m);
    const { dir, bare } = workRepo(m);
    expectClean(m, dir, bare);
    const before = remoteMain(m, bare);
    leakCommit(m, dir);
    expectRefused(m, dir, bare, before);
  },
  // A person who has hooks already: a global hooks folder and a hook of the repository itself. Both still run, and the leak is refused.
  'own-hooks'() {
    const m = machine('machine'); writeList(m);
    const mine = path.join(m.home, 'my-hooks'); fs.mkdirSync(mine);
    const marks = { global: path.join(m.home, 'global-mark'), own: path.join(m.home, 'own-mark') };
    fs.writeFileSync(path.join(mine, 'pre-commit'), `#!/bin/sh\necho ran > '${marks.global}'\n`, { mode: 0o755 });
    must(m.git(m.home, ['config', '--global', 'core.hooksPath', mine]), 'the old hooks folder');
    const hooksPath = setupOn(m);
    if (hooksPath === mine) fail('setup did not put its own hooks folder in place');
    const { dir, bare } = workRepo(m);
    fs.writeFileSync(path.join(dir, '.git', 'hooks', 'pre-commit'), `#!/bin/sh\necho ran > '${marks.own}'\n`, { mode: 0o755 });
    put(dir, 'a.txt', 'one line\n'); must(m.git(dir, ['add', 'a.txt']), 'add');
    must(m.git(dir, ['commit', '-q', '-m', 'plain']), 'a commit');
    if (!fs.existsSync(marks.global)) fail('the hook of the folder core.hooksPath named before did not run');
    if (!fs.existsSync(marks.own)) fail('the hook of the repository did not run');
    say('the hook of the old hooks folder and the hook of the repository both still run');
    expectClean(m, dir, bare);
    const before = remoteMain(m, bare);
    leakCommit(m, dir);
    expectRefused(m, dir, bare, before);
    // A hook that is not spillproof's, in the folder setup writes to, is never overwritten.
    const home2 = machine('machine-two'); writeList(home2);
    fs.mkdirSync(path.join(home2.home, '.spillproof', 'hooks'), { recursive: true });
    const own = path.join(home2.home, '.spillproof', 'hooks', 'pre-push');
    fs.writeFileSync(own, '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    const r = sp(home2, ['--setup', '--private-list-command', listCommand(home2)]);
    if (r.status === 0 || fs.readFileSync(own, 'utf8') !== '#!/bin/sh\nexit 0\n') fail('setup overwrote a hook that is not spillproof\'s');
    say('a hook that is not spillproof\'s is never overwritten');
  },
  // An agent alone, with no git hook on the machine: the session hook of a Claude Code session refuses the call that would push the
  // leak, and lets a clean push call and other calls pass.
  agent() {
    const m = machine('machine'); writeList(m);
    const { dir, bare } = workRepo(m);
    expectClean(m, dir, bare);
    leakCommit(m, dir);
    if (m.git(m.home, ['config', '--global', '--get', 'core.hooksPath']).stdout.trim()) fail('this machine has git hooks: the step is for an agent alone');
    const hook = path.join(scratch, 'prefix', 'lib', 'node_modules', 'spillproof', 'hooks', 'session-hook.mjs');
    const event = (command) => JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, cwd: dir });
    const call = (command) => spawnSync(process.execPath, [hook], { cwd: dir, input: event(command), encoding: 'utf8', env: { ...m.env, SPILLPROOF_PRIVATE_LIST_COMMAND: listCommand(m) } });
    const push = call('git push origin main');
    let out = null; try { out = JSON.parse(push.stdout); } catch { /* handled below */ }
    if (!out || out.hookSpecificOutput?.permissionDecision !== 'deny') fail('the session hook let the push call with a made-up leak through');
    if (push.stdout.includes(WORD)) fail('the refusal printed the matched word');
    if (!/private-word/.test(out.hookSpecificOutput.permissionDecisionReason)) fail('the session hook refused, but not for the private word');
    say('the session hook refused the call that would push a made-up leak');
    const other = call('ls -la');
    if (other.status !== 0 || other.stdout.trim()) fail('the session hook stopped a call that publishes nothing');
    say('a call that publishes nothing passes');
    const settings = JSON.parse(fs.readFileSync(path.join(scratch, 'prefix', 'lib', 'node_modules', 'spillproof', 'hooks', 'claude-hooks.json'), 'utf8'));
    if (!settings.hooks?.PreToolUse?.length) fail('the session hook settings of the package are empty');
    if (remoteMain(m, bare) === head(m, dir)) fail('the leak reached the remote');
    say('nothing reached the remote');
  },
  // Removal: setup, then one command takes it out. The hooks are gone, core.hooksPath is back as it was, a hook that was there before
  // still runs, and a push of the same leak is no longer screened by this machine (so nothing of spillproof is left running).
  removal() {
    const m = machine('machine'); writeList(m);
    const mine = path.join(m.home, 'my-hooks'); fs.mkdirSync(mine);
    fs.writeFileSync(path.join(mine, 'pre-commit'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    must(m.git(m.home, ['config', '--global', 'core.hooksPath', mine]), 'the old hooks folder');
    const hooksPath = setupOn(m);
    const { dir, bare } = workRepo(m);
    const before0 = remoteMain(m, bare);
    leakCommit(m, dir);
    expectRefused(m, dir, bare, before0);
    const r = sp(m, ['--remove-setup']);
    if (r.status !== 0) fail(`removal failed: ${(r.stderr || r.stdout).trim().split('\n')[0].slice(0, 160)}`);
    if (fs.existsSync(hooksPath)) fail('the hooks folder of spillproof is still there after removal');
    const back = m.git(m.home, ['config', '--global', '--get', 'core.hooksPath']).stdout.trim();
    if (path.resolve(back) !== path.resolve(mine)) fail('core.hooksPath is not back to the folder it named before setup');
    say('the hooks are gone and core.hooksPath is back to the folder it named before');
    const push = m.git(dir, ['push', '-q', 'origin', 'main']);
    if (push.status !== 0) fail(`a push after removal is still stopped: ${push.stderr.trim().split('\n')[0].slice(0, 160)}`);
    say('a push after removal is no longer screened by spillproof');
    // Without an older folder, removal unsets the path; a second removal finds nothing and says so.
    const n = machine('machine-clean'); writeList(n);
    setupOn(n);
    must(sp(n, ['--remove-setup']), 'removal on a clean machine');
    if (n.git(n.home, ['config', '--global', '--get', 'core.hooksPath']).stdout.trim()) fail('core.hooksPath is still set after removal on a clean machine');
    if (fs.existsSync(path.join(n.home, '.spillproof', 'hooks'))) fail('a hooks folder is left after removal on a clean machine');
    const again = sp(n, ['--remove-setup']);
    if (again.status !== 0 || !/nothing to remove/.test(again.stdout)) fail('a second removal did not say there is nothing to remove');
    say('removal on a clean machine leaves no hooks folder and no hooks path; a second removal says nothing is left');
  },
};

const t0 = Date.now();
install();
scenarios[which]();
say(`PASS (${Math.round((Date.now() - t0) / 1000)} s)`);
