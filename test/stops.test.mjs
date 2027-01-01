// The CI steps of scripts/stops.mjs: each passes only when the push is stopped, in time, with its reason.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { push, runStep, STEPS } from '../scripts/stops.mjs';
import { ROOT } from '../src/selfcheck.mjs';

const NAMES = ['stops-list-missing', 'stops-list-empty', 'stops-list-slow', 'stops-list-half-read', 'stops-list-refused', 'stops-no-network', 'stops-gitleaks-missing', 'stops-gitleaks-old', 'stops-gitleaks-crash', 'stops-gitleaks-hang', 'stops-scanner-missing', 'stops-scanner-half-copied', 'stops-many-files', 'stops-two-pushes', 'stops-full-disk', 'stops-shallow-clone', 'stops-no-base-commit'];
const stub = (body) => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lg-stub-')), 'scanner.mjs'); fs.writeFileSync(f, body); return f; };

test('the steps are the seventeen named ones', () => assert.deepEqual(Object.keys(STEPS), NAMES));

test('the ci workflow has one step of each name, and the gate waits for the job', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  for (const n of NAMES) assert.equal(yml.split('\n').filter((l) => l.trim() === `- name: ${n}`).length, 1, n);
  assert.match(yml, /needs: \[test, versions, example, refuses, stops, contract, engine, metrics, shipsheet, app-alone, app-meets-engine, push-time, push-time-large, setup-mac, setup-linux\]/);
});

for (const n of NAMES) {
  test(`${n} passes on the real scanner and prints no matched value`, async () => {
    const r = await runStep(n);
    assert.equal(r.ok, true, r.why);
    assert.doesNotMatch(r.why, /zqx/);
  });
}

test('a step fails when the scanner lets the push through', async () => {
  for (const n of ['stops-list-empty', 'stops-gitleaks-crash']) {
    const r = await runStep(n, { cli: stub('process.exit(0);\n') });
    assert.equal(r.ok, false, n);
  }
});

test('an unknown step name fails', async () => assert.equal((await runStep('stops-nothing')).ok, false));

test('a hook that ends before it reads its input is a stopped push, not a crash', async () => {
  const hook = stub('exit 1\n');
  const r = await push({ work: os.tmpdir(), env: { PATH: process.env.PATH }, remote: 'none', hook, lines: 'x'.repeat(5_000_000) });
  assert.equal(r.status, 1);
});
