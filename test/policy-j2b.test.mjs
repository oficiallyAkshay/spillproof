import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runGate } from '../src/gate.mjs';
import { loadPolicy, POLICY_FILE } from '../src/policy.mjs';
import { checkPath } from '../src/allowlist.mjs';
import { candidate, gateOpts, CLEAN, J2B } from './helpers.mjs';

const run = (kind, name, o = {}) => runGate(candidate([CLEAN, path.join(J2B, kind, name)]), gateOpts(o));
const policyJson = JSON.parse(fs.readFileSync(POLICY_FILE, 'utf8'));

test('policy.json holds no waiver for a named file or lockfile of another repository', () => {
  assert.equal(policyJson.fileRuleAllow, undefined);
  assert.deepEqual(policyJson.lockfileAllow.map((a) => a.glob), ['rust/Cargo.lock']);
  assert.equal(policyJson.lineAllow, undefined);
  assert.deepEqual(policyJson.pathAllow.map((a) => a.glob), ['**/.gitignore', '**/.npmignore', '.pre-commit-config.yaml', '.ossemble/state.json', 'templates/*/.pre-commit-config.yaml', 'examples/*/.pre-commit-config.yaml', 'templates/coderabbit/.coderabbit.yaml']);
});
test('rust/Cargo.lock is allowed, and a root Cargo.lock or another .lock is not', () => {
  const policy = loadPolicy();
  assert.equal(checkPath('rust/Cargo.lock', { policy }), null);
  assert.equal(checkPath('Cargo.lock', { policy }), 'other-lockfile');
  assert.equal(checkPath('rust/other.lock', { policy }), 'other-lockfile');
});
test('the pre-commit config at the root passes, and a nested copy still fails', () => {
  const policy = loadPolicy();
  assert.equal(checkPath('.pre-commit-config.yaml', { policy }), null);
  assert.equal(checkPath('sub/.pre-commit-config.yaml', { policy }), 'disallowed-file');
});
test('the dotfiles ossemble ships on purpose pass, and look-alikes still fail', () => {
  const policy = loadPolicy();
  for (const p of ['.ossemble/state.json', 'templates/boot/.pre-commit-config.yaml', 'examples/minimal/.pre-commit-config.yaml', 'templates/coderabbit/.coderabbit.yaml']) assert.equal(checkPath(p, { policy }), null, p);
  assert.equal(checkPath('.ossemble/other.json', { policy }), 'disallowed-dir');
  assert.equal(checkPath('a/.ossemble/state.json', { policy }), 'disallowed-dir');
  assert.equal(checkPath('templates/a/b/.pre-commit-config.yaml', { policy }), 'disallowed-file');
  assert.equal(checkPath('templates/coderabbit/.other.yaml', { policy }), 'disallowed-file');
  assert.equal(checkPath('.coderabbit.yaml', { policy }), 'disallowed-file');
});
test('a root uv.lock is an other-lockfile finding again', () => assert.equal(checkPath('uv.lock', { policy: loadPolicy() }), 'other-lockfile'));
test('a real-looking home path in test/mod.test.ts and test/hook-redact.test.ts is reported', () => {
  const res = run('plant', 'paths-in-former-waiver-files');
  for (const f of ['src/paths.ts', 'test/mod.test.ts', 'test/hook-redact.test.ts']) {
    assert.ok(res.findings.some((x) => x.rule === 'private-path' && x.file === f), f);
  }
});
