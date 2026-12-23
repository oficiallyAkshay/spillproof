import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runGate } from '../src/gate.mjs';
import { loadPolicy, POLICY_FILE } from '../src/policy.mjs';
import { checkPath } from '../src/allowlist.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { candidate, gateOpts, CLEAN } from './helpers.mjs';

const J = path.join(ROOT, 'fixtures-j2b');
const run = (kind, name, o = {}) => runGate(candidate([CLEAN, path.join(J, kind, name)]), gateOpts(o));
const policyJson = JSON.parse(fs.readFileSync(POLICY_FILE, 'utf8'));

test('policy.json holds no waiver for a named file or lockfile of another repository', () => {
  assert.equal(policyJson.fileRuleAllow, undefined);
  assert.equal(policyJson.lockfileAllow, undefined);
  assert.deepEqual(loadPolicy().fileRuleAllow, []);
  assert.deepEqual(policyJson.lineAllow.entries, []);
  assert.deepEqual(policyJson.pathAllow.map((a) => a.glob), ['**/.gitignore', '**/.npmignore']);
});
test('a root uv.lock is an other-lockfile finding again', () => assert.equal(checkPath('uv.lock', { policy: loadPolicy() }), 'other-lockfile'));
test('a real-looking home path in test/mod.test.ts and test/hook-redact.test.ts is reported', () => {
  const res = run('plant', 'paths-in-former-waiver-files');
  for (const f of ['src/paths.ts', 'test/mod.test.ts', 'test/hook-redact.test.ts']) {
    assert.ok(res.findings.some((x) => x.rule === 'private-path' && x.file === f), f);
  }
});
