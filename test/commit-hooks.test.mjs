// pre-commit, commit-msg, the one setup command, the audit and the CI rules file. Every word and leak is put together while the test runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { runPreCommit, runCommitMsg } from '../src/precommit.mjs';
import { setup } from '../src/setup.mjs';
import { mk, sh, GIT_ENV } from './helpers.mjs';

const WORD = ['quillmoor', 'harbour'].join('');
const ADDR = ['192', '168', '7', '9'].join('.');
const CLI = path.join(ROOT, 'bin', 'spillproof.mjs');
const cmd = (lines) => { const f = path.join(mk('hook-'), 'list'); fs.writeFileSync(f, `${lines.join('\n')}\n`); return `cat ${f}`; };
const env = { ...GIT_ENV, PATH: process.env.PATH };
const repo = () => { const d = mk('hook-repo-'); sh(d, ['init', '-q', '-b', 'main']); return d; };
const stage = (d, text) => { fs.writeFileSync(path.join(d, 'a.mjs'), text); sh(d, ['add', 'a.mjs']); };

test('pre-commit refuses a staged private word and a staged private address, and prints neither', () => {
  const d = repo(); const opts = { privateListCommand: cmd([WORD]) };
  stage(d, `// ${WORD.toUpperCase()}\n`);
  const a = runPreCommit({ dir: d, opts, env });
  assert.equal(a.code, 1); assert.ok(a.lines.some((l) => l.startsWith('private-word ')));
  stage(d, `export const host = "${ADDR}";\n`);
  const b = runPreCommit({ dir: d, opts, env });
  assert.equal(b.code, 1); assert.ok(b.lines.some((l) => l.startsWith('private-ip ')));
  assert.ok(![...a.lines, ...b.lines].join('\n').toLowerCase().includes(WORD) && !b.lines.join('').includes(ADDR));
  stage(d, 'export const a = 1;\n');
  assert.equal(runPreCommit({ dir: d, opts, env }).code, 0);
});

test('pre-commit warns and lets the commit through when the list cannot be read; a private repository gets keys only', () => {
  const d = repo(); stage(d, `// ${WORD}\n`);
  const slow = runPreCommit({ dir: d, opts: { privateListCommand: 'sleep 3' }, env });
  assert.equal(slow.code, 0); assert.match(slow.lines.join(), /warning/);
  const none = runPreCommit({ dir: d, opts: { privateListCommand: 'exit 3' }, env });
  assert.equal(none.code, 0); assert.match(none.lines.join(), /warning/);
  sh(d, ['remote', 'add', 'origin', 'https://example.invalid/team/vaultside.git']);
  stage(d, `export const host = "${ADDR}";\n`);
  assert.equal(runPreCommit({ dir: d, opts: { privateListCommand: cmd([WORD]), privateRepoNames: ['vaultside'] }, env }).code, 0);
});

test('pre-commit names the file and line of a dated remark, and a merge answers only for its own lines', () => {
  const REMARK = ['// one order (owner, 2026-', '01-02)'].join('');
  const d = repo(); const opts = { privateListCommand: cmd([WORD]) }; const check = () => runPreCommit({ dir: d, opts, env });
  const put = (f, text) => { fs.writeFileSync(path.join(d, f), text); sh(d, ['add', f]); };
  const id = { name: 'T', email: 't@example.com' }; const commit = (m) => sh(d, ['commit', '-q', '-m', m], id);
  put('a.mjs', 'export const a = 1;\n'); put('b.mjs', 'export const b = 1;\n'); commit('first');
  put('a.mjs', `export const a = 1;\n\n${REMARK}\n`);
  const r = check();
  assert.equal(r.code, 1); assert.ok(r.lines.includes('owner-remark staged:a.mjs:3'), r.lines.join());
  assert.ok(!r.lines.join().includes('one order'));
  // The other side holds the remark and a private word already.
  sh(d, ['switch', '-q', '-c', 'side']); put('a.mjs', `export const a = 1;\n\n${REMARK}\n// ${WORD}\n`); commit('side');
  sh(d, ['switch', '-q', 'main']); put('b.mjs', 'export const b = 2;\n'); commit('main');
  sh(d, ['merge', '-q', '--no-commit', '--no-ff', 'side'], id);
  assert.equal(check().code, 0, check().lines.join());
  put('b.mjs', `export const b = 2;\n${REMARK}\n`);
  assert.deepEqual(check().lines.filter((l) => l.startsWith('owner-remark')), ['owner-remark staged:b.mjs:2']);
});

test('commit-msg refuses a private word in the message', () => {
  const d = repo(); const opts = { privateListCommand: cmd([WORD]) };
  const read = (f) => fs.readFileSync(f, 'utf8');
  const f = path.join(mk('msg-'), 'MSG');
  fs.writeFileSync(f, `move the ${WORD} folder\n`);
  assert.equal(runCommitMsg({ dir: d, file: f, opts, env, read }).code, 1);
  fs.writeFileSync(f, 'move a folder\n');
  assert.equal(runCommitMsg({ dir: d, file: f, opts, env, read }).code, 0);
});

test('one setup command installs three hooks, saves the command on this machine only, and keeps a hook that was there', () => {
  const home = mk('setup-home-'); const gcfg = path.join(home, 'gitconfig');
  const prevDir = path.join(home, 'prev'); fs.mkdirSync(prevDir);
  fs.writeFileSync(path.join(prevDir, 'pre-commit'), '#!/bin/sh\necho ran-before > "$PREV_MARK"\n', { mode: 0o755 });
  const run = (args, extra = {}) => spawnSync('git', args, { encoding: 'utf8', env: { ...env, HOME: home, GIT_CONFIG_GLOBAL: gcfg, GIT_CONFIG_NOSYSTEM: '1', ...extra } });
  run(['config', '--global', 'core.hooksPath', prevDir]);
  const r = spawnSync('node', [CLI, '--setup', '--private-list-command', cmd([WORD])], { encoding: 'utf8', env: { ...env, HOME: home, GIT_CONFIG_GLOBAL: gcfg, GIT_CONFIG_NOSYSTEM: '1', SPILLPROOF_HOME: path.join(home, '.sp') } });
  assert.equal(r.status, 0, r.stderr);
  const hooks = path.join(home, '.sp', 'hooks');
  for (const h of ['pre-commit', 'commit-msg', 'pre-push']) assert.ok(fs.statSync(path.join(hooks, h)).mode & 0o100, h);
  assert.equal(fs.statSync(path.join(home, '.sp', 'config.json')).mode & 0o777, 0o600);
  assert.equal(run(['config', '--global', 'core.hooksPath']).stdout.trim(), hooks);
  // a real commit in a new repository: the private word in the message is refused, a clean one runs the old hook after ours
  const d = mk('setup-repo-'); const g = (a, e = {}) => spawnSync('git', a, { cwd: d, encoding: 'utf8', env: { ...env, HOME: home, GIT_CONFIG_GLOBAL: gcfg, GIT_CONFIG_NOSYSTEM: '1', SPILLPROOF_HOME: path.join(home, '.sp'), ...e } });
  g(['init', '-q', '-b', 'main']); fs.writeFileSync(path.join(d, 'a.txt'), 'x\n'); g(['add', 'a.txt']);
  const mark = path.join(home, 'mark');
  assert.notEqual(g(['commit', '-q', '-m', `about ${WORD}`, '--author', 'A <a@example.invalid>'], { PREV_MARK: mark }).status, 0);
  const ok = g(['commit', '-q', '-m', 'about nothing', '--author', 'A <a@example.invalid>'], { PREV_MARK: mark, GIT_COMMITTER_NAME: 'A', GIT_COMMITTER_EMAIL: 'a@example.invalid' });
  assert.equal(ok.status, 0, ok.stderr); assert.ok(fs.existsSync(mark), 'the hook that was there still ran');
});

test('setup refuses to overwrite a hook that is not spillproof\'s in its own folder', () => {
  const home = mk('setup-keep-'); fs.mkdirSync(path.join(home, 'hooks')); fs.writeFileSync(path.join(home, 'hooks', 'pre-push'), '#!/bin/sh\nexit 0\n');
  const r = setup({ home, node: process.execPath, cli: CLI, env: { ...GIT_ENV, GIT_CONFIG_GLOBAL: path.join(home, 'gitconfig') } });
  assert.equal(r.ok, false); assert.match(r.message, /already/);
});

test('setup puts the hooks path back when it names a folder that is gone, and chains nothing to it', () => {
  const home = mk('setup-gone-'); const gcfg = path.join(home, 'gitconfig'); const gone = path.join(home, 'removed', 'hooks');
  const genv = { ...GIT_ENV, GIT_CONFIG_GLOBAL: gcfg };
  spawnSync('git', ['config', '--global', 'core.hooksPath', gone], { env: genv });
  const r = setup({ home, node: process.execPath, cli: CLI, env: genv });
  assert.equal(r.ok, true); assert.ok(!r.message.includes('named before'));
  assert.equal(spawnSync('git', ['config', '--global', '--get', 'core.hooksPath'], { encoding: 'utf8', env: genv }).stdout.trim(), path.join(home, 'hooks'));
  assert.ok(!fs.readFileSync(path.join(home, 'hooks', 'pre-commit'), 'utf8').includes(gone));
});

test('the audit reads a whole repository and its history; before-public refuses to run without a private list', () => {
  const d = repo(); stage(d, 'export const a = 1;\n'); sh(d, ['commit', '-q', '-m', `old ${WORD}`]);
  const run = (flag, command) => spawnSync('node', [CLI, flag, d, '--json'], { encoding: 'utf8', env: { ...env, ...(command ? { SPILLPROOF_PRIVATE_LIST_COMMAND: command } : {}), SPILLPROOF_FINDINGS_DIR: mk('f-') } });
  const withList = JSON.parse(run('--audit', cmd([WORD])).stdout);
  assert.ok(withList.findings.some((f) => f.rule === 'private-word' && f.where.startsWith('commit:')));
  const none = JSON.parse(run('--before-public').stdout);
  assert.ok(none.findings.some((f) => f.rule === 'private-list-missing'));
});

test('the CI check takes a repository\'s own public rules file in place of the default', () => {
  const d = repo(); stage(d, `export const host = "${ADDR}";\n`); sh(d, ['commit', '-q', '-m', 'add']);
  const own = path.join(mk('rules-'), 'own.toml'); fs.writeFileSync(own, '[extend]\nuseDefault = true\n');
  const run = (extra) => spawnSync('node', [CLI, '--ci', ...extra, d], { encoding: 'utf8', env });
  assert.equal(run([]).status, 1, 'the default rules refuse the address');
  assert.equal(run(['--rules', own]).status, 0, 'a rules file with no address rule lets it through');
});

test('pre-commit and commit-msg use the lines of the private list already held in memory, with no command to run', () => {
  const d = repo(); const opts = { privateLines: [WORD] };
  stage(d, `// ${WORD}\n`);
  const a = runPreCommit({ dir: d, opts, env });
  assert.equal(a.code, 1); assert.ok(a.lines.some((l) => l.startsWith('private-word ')));
  const f = path.join(d, 'msg'); fs.writeFileSync(f, `note ${WORD}\n`);
  assert.equal(runCommitMsg({ dir: d, file: f, opts, env, read: (p) => fs.readFileSync(p, 'utf8') }).code, 1);
});
