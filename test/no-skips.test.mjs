// CI fails when a test is skipped, unless the workflow names the skip and its reason (scripts/no-skips.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { mk } from './helpers.mjs';

const dir = mk('ns-');
function suite(body) {
  const f = path.join(dir, `t${Math.random().toString(36).slice(2)}.test.mjs`);
  fs.writeFileSync(f, `import test from 'node:test';\n${body}\n`);
  return f;
}
const runTests = (f, log) => spawnSync('node', ['--test', '--test-reporter', path.join(ROOT, 'scripts/skip-log.mjs'), '--test-reporter-destination', log, f], { encoding: 'utf8', env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
const gate = (log, ...args) => spawnSync('node', [path.join(ROOT, 'scripts/no-skips.mjs'), log, ...args], { encoding: 'utf8' });

test('a skipped test fails the check; a ran test does not', () => {
  const log = path.join(dir, 'a.log');
  runTests(suite("test('ran fine', () => {});\ntest('left out one', { skip: true }, () => {});"), log);
  const r = gate(log);
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /left out one/);
  assert.doesNotMatch(r.stderr, /ran fine/);
  const log2 = path.join(dir, 'b.log');
  runTests(suite("test('ran fine', () => {});"), log2);
  assert.equal(gate(log2).status, 0);
});

test('a skip the workflow names with a reason passes; a name with no reason, or no log, is refused', () => {
  const log = path.join(dir, 'c.log');
  runTests(suite("test('as root only', { skip: 'root' }, () => {});"), log);
  assert.equal(gate(log, '--allow', 'as root only | the runner is not root').status, 0);
  assert.equal(gate(log, '--allow', 'as root only').status, 2);
  assert.equal(gate(path.join(dir, 'none.log')).status, 2);
  assert.equal(gate(log, '--allow', 'other name | a reason').status, 1);
});
