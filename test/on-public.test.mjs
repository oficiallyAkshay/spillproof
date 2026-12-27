// The scan after a repository goes public. A fake `gh` on PATH stands for GitHub: it clones a local repository, answers empty
// lists and records the visibility switch with the token it came with. Every key is put together while the test runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { onPublic } from '../src/onpublic.mjs';
import { mk, sh, GIT_ENV } from './helpers.mjs';

const CLI = path.join(ROOT, 'bin', 'spillproof.mjs');
const OK = { name: 'test-bot', email: 'test-bot@users.noreply.github.com' };
const KEY = 'AKIA' + 'Q7ZXKD4MWPLN3RTB';
const ADMIN = ['admin', 'token', 'made', 'up'].join('-');

const repo = (files) => {
  const d = mk('pub-src-'); sh(d, ['init', '-q', '-b', 'main']);
  for (const [f, t] of Object.entries(files)) fs.writeFileSync(path.join(d, f), t);
  sh(d, ['add', '-A']); sh(d, ['commit', '-q', '-m', 'add'], OK);
  return d;
};
// The fake gh: `repo clone` copies SRC; PATCH writes the token it was given to LOG and flips the state; other reads are empty.
function fakeGhDir(src) {
  const bin = mk('pub-bin-'); const state = path.join(bin, 'state'); const log = path.join(bin, 'log');
  fs.writeFileSync(path.join(bin, 'gh'), `#!/bin/sh
case "$1" in
  repo) git clone -q "${src}" "$4"; exit $? ;;
  api)
    case "$*" in
      *PATCH*) echo "$GH_TOKEN" >> "${log}"; echo private > "${state}"; exit 0 ;;
      *--jq\\ .updated_at) date -u -d @$(( $(date +%s) - 300 )) +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u -r $(( $(date +%s) - 300 )) +%Y-%m-%dT%H:%M:%SZ; exit 0 ;;
      *--jq\\ .private) [ -f "${state}" ] && echo true || echo false; exit 0 ;;
    esac
    exit 0 ;;
esac
exit 1
`, { mode: 0o755 });
  return { bin, switched: () => fs.existsSync(state), tokens: () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n') : []) };
}
const run = (src, env = {}) => {
  const g = fakeGhDir(src);
  const r = spawnSync('node', [CLI, '--on-public', 'someone/example'], { env: { ...GIT_ENV, HOME: mk('home-'), PATH: `${g.bin}:${process.env.PATH}`, GH_TOKEN: 'workflow-token-made-up', SPILLPROOF_PUBLIC_AT: new Date(Date.now() - 90000).toISOString(), ...env }, encoding: 'utf8' });
  return { r, g, out: r.stdout + r.stderr };
};

test('with an admin token a repository holding a key is private again, and the time public is written', () => {
  const { r, g, out } = run(repo({ 'a.mjs': `export const k = '${KEY}';\n` }), { SPILLPROOF_ADMIN_TOKEN: ADMIN });
  assert.equal(r.status, 1, out);
  assert.ok(g.switched());
  assert.deepEqual(g.tokens(), [ADMIN]);
  assert.match(r.stdout, /private again after \d+ (seconds|minutes) public \(public since /);
  assert.match(r.stdout, /change every key found/);
  assert.ok(!out.includes(KEY) && !out.includes(ADMIN));
});

test('without the token the same case only reports and fails the run', () => {
  const { r, g, out } = run(repo({ 'a.mjs': `export const k = '${KEY}';\n` }));
  assert.equal(r.status, 1, out);
  assert.ok(!g.switched());
  assert.match(r.stdout, /no admin token is set, so the repository stays public/);
});

// The audit reads history with `git diff-pairs` (git 2.49 or newer); an older git cannot read a clean repository, so that run is skipped there.
const gitV = /(\d+)\.(\d+)/.exec(spawnSync('git', ['--version'], { encoding: 'utf8' }).stdout) || [0, 0, 0];
const NEW_GIT = Number(gitV[1]) > 2 || (Number(gitV[1]) === 2 && Number(gitV[2]) >= 49);

test('a clean audit stays public and the token is never used', () => {
  let called = 0;
  const r = onPublic({ target: 'o/n', audit: () => ({ pass: true, findings: [], unreadable: [], notes: [] }), hasToken: true, setPrivate: () => { called++; return { ok: true }; } });
  assert.equal(r.code, 0); assert.equal(called, 0); assert.match(r.lines.join('\n'), /stays public/);
});

test('a part not read with no find fails the run with code 2 and never makes it private', () => {
  let called = 0;
  const r = onPublic({ target: 'o/n', audit: () => ({ pass: false, findings: [], unreadable: [{ part: 'issues', why: 'x' }], notes: [] }), hasToken: true, setPrivate: () => { called++; return { ok: true }; } });
  assert.equal(r.code, 2); assert.equal(called, 0);
});

test('a clean repository stays public and the token is never used (whole command)', { skip: !NEW_GIT }, () => {
  const { r, g, out } = run(repo({ 'a.mjs': 'export const a = 1;\n' }), { SPILLPROOF_ADMIN_TOKEN: ADMIN });
  assert.equal(r.status, 0, out);
  assert.ok(!g.switched());
  assert.match(r.stdout, /stays public/);
});

test('a doubtful find only reports even with a token; a refused switch is said plainly', () => {
  const audit = (rule) => () => ({ pass: false, findings: [{ rule, where: 'x', count: 1 }], unreadable: [], notes: [] });
  let called = 0;
  const doubtful = onPublic({ target: 'o/n', audit: audit('us-ssn'), hasToken: true, setPrivate: () => { called++; return { ok: true }; } });
  assert.equal(called, 0); assert.equal(doubtful.madePrivate, false); assert.equal(doubtful.code, 1);
  assert.match(doubtful.lines.join('\n'), /only doubtful finds/);
  const refused = onPublic({ target: 'o/n', audit: audit('aws-access-token'), hasToken: true, setPrivate: () => ({ ok: false, why: 'GitHub refused: 403' }) });
  assert.equal(refused.madePrivate, false);
  assert.match(refused.lines.join('\n'), /could NOT be made private/);
});

test('a private list, a settings file or a local folder is refused at start', () => {
  const d = repo({ 'a.mjs': 'export const a = 1;\n' });
  const e = { ...GIT_ENV, HOME: mk('home-') };
  assert.equal(spawnSync('node', [CLI, '--on-public', 'someone/example', '--config', 'x'], { env: e, encoding: 'utf8' }).status, 2);
  assert.equal(spawnSync('node', [CLI, '--on-public', 'someone/example'], { env: { ...e, SPILLPROOF_PRIVATE_LIST_COMMAND: 'cat x' }, encoding: 'utf8' }).status, 2);
  assert.equal(spawnSync('node', [CLI, '--on-public', d], { env: e, encoding: 'utf8' }).status, 2);
});

test('the action script runs the public event with the repository name, and its exit code is the command\'s', () => {
  const src = repo({ 'a.mjs': `export const k = '${KEY}';\n` });
  const g = fakeGhDir(src);
  const summary = path.join(g.bin, 'summary');
  const r = spawnSync('sh', [path.join(ROOT, 'action', 'run.sh')], { env: { ...GIT_ENV, HOME: mk('home-'), PATH: `${g.bin}:${process.env.PATH}`, EVENT: 'public', REPOSITORY: 'someone/example', HEAD: 'a'.repeat(40), BASE: '', ACTION_PATH: ROOT, GH_TOKEN: 'workflow-token-made-up', SPILLPROOF_ADMIN_TOKEN: ADMIN, GITHUB_STEP_SUMMARY: summary, RUNNER_TEMP: g.bin, REFUSED: '' }, encoding: 'utf8' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(g.switched());
  assert.match(fs.readFileSync(summary, 'utf8'), /private again after/);
});

test('run by hand with no event time, the public time is read from the repository, not zero', () => {
  const { r, out } = run(repo({ 'a.mjs': `export const k = '${KEY}';\n` }), { SPILLPROOF_ADMIN_TOKEN: ADMIN, SPILLPROOF_PUBLIC_AT: '' });
  assert.equal(r.status, 1, out);
  assert.match(r.stdout, /private again after [1-9]\d* minutes? public \(public since /);
});
