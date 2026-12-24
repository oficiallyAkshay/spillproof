// The CI steps of scripts/refuses.mjs: each passes only when the scanner refuses its made-up leak.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runStep, STEPS } from '../scripts/refuses.mjs';
import { ROOT } from '../src/selfcheck.mjs';

const NAMES = ['refuses-old-history', 'refuses-private-words', 'refuses-repo-names', 'refuses-keys', 'refuses-addresses', 'refuses-contacts', 'refuses-files', 'refuses-missing-list'];
const stub = (body) => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lg-stub-')), 'scanner.mjs'); fs.writeFileSync(f, body); return f; };

test('the steps are the eight named ones', () => assert.deepEqual(Object.keys(STEPS), NAMES));

test('the ci workflow has one step of each name', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  for (const n of NAMES) assert.equal(yml.split('\n').filter((l) => l.trim() === `- name: ${n}`).length, 1, n);
});

for (const n of NAMES) {
  test(`${n} passes on the real scanner and prints no matched value`, () => {
    const r = runStep(n);
    assert.equal(r.ok, true, r.why);
    assert.doesNotMatch(r.why, /zqx|hollow|ghp_|10\.42|jane/);
  });
  test(`${n} fails when the scanner lets the leak pass`, () => {
    const r = runStep(n, { cli: stub('process.exit(0);\n') });
    assert.equal(r.ok, false); assert.match(r.why, /let the leak pass|without the leak/);
  });
  test(`${n} fails when the scanner refuses everything`, () => {
    const r = runStep(n, { cli: stub('console.error("refused: anything x1");process.exit(1);\n') });
    assert.equal(r.ok, false); assert.match(r.why, /without the leak/);
  });
}

test('an unknown step name fails', () => assert.equal(runStep('refuses-nothing').ok, false));
