// An older partner is never broken by a newer one: the contract against the last released one, and the old app against the newest engine.
// All data is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadContract } from '../scripts/contract-lib.mjs';
import { LAST_RELEASE, breaking, runCheck, oldReaderProblems, majorOf } from '../scripts/compat.mjs';

const older = () => loadContract(LAST_RELEASE, { schemasOnly: true });
const copy = () => structuredClone(older());

test('contract-compat: the contract holds every field of the last release', () => {
  assert.deepEqual(runCheck('contract-compat'), []);
});

test('a renamed field with no new major version fails; with a new major version it passes', () => {
  const next = copy();
  // Rename a field of the common shapes: kind_counts.count becomes kind_counts.number.
  const items = next.schemas.common.$defs.kind_counts.items;
  items.properties.number = items.properties.count; delete items.properties.count;
  items.required = items.required.map((x) => (x === 'count' ? 'number' : x));
  const problems = breaking(older(), next);
  assert.ok(problems.some((p) => /count is removed or renamed/.test(p)), problems.join('\n'));
  next.schemas.common.$defs.version.properties.major.const = 2;
  assert.equal(majorOf(next), 2);
  assert.deepEqual(breaking(older(), next), []);
});

test('a retyped field and a removed state fail, an added field and an added state pass', () => {
  const next = copy();
  next.schemas.common.$defs.count.type = 'string';
  assert.ok(breaking(older(), next).some((p) => /retyped/.test(p)));
  const states = copy();
  states.schemas.common.$defs.repo_state.enum = ['clear', 'leak_open'];
  assert.ok(breaking(older(), states).some((p) => /no longer allows "unreadable"/.test(p)));
  const added = copy();
  added.schemas.common.$defs.repo_state.enum.push('quarantined');
  added.schemas.common.$defs.kind_counts.items.properties.added_later = { type: 'integer' };
  assert.deepEqual(breaking(older(), added), []);
});

test('a major version that goes down fails', () => {
  const next = copy();
  next.schemas.common.$defs.version.properties.major.const = 0;
  assert.ok(breaking(older(), next).some((p) => /went down/.test(p)));
});

test('old-app-newer-engine: the client of the last contract reads every answer of the newest engine', () => {
  assert.deepEqual(runCheck('old-app-newer-engine'), []);
  assert.deepEqual(oldReaderProblems(older()), []);
});

test('the old client fails when the newest engine drops a field it needs', () => {
  const stricter = copy();
  stricter.schemas.status.required = [...stricter.schemas.status.required, 'field_the_engine_never_sends'];
  stricter.schemas.status.properties.field_the_engine_never_sends = { type: 'integer' };
  assert.ok(oldReaderProblems(stricter).some((p) => /missing field_the_engine_never_sends/.test(p)));
});

test('the last release folder holds every schema of the contract', () => {
  const names = fs.readdirSync(path.join(LAST_RELEASE)).sort();
  assert.deepEqual(names, fs.readdirSync(path.dirname(LAST_RELEASE)).filter((f) => f.endsWith('.schema.json')).sort());
});

test('the cases of the old app have a test of the app and a named step of ci', () => {
  const swift = fs.readFileSync(new URL('../app/Tests/SpillproofKitTests/ClientTests.swift', import.meta.url), 'utf8');
  const ci = fs.readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  const cases = { 'old-app-new-field': 'testOldAppNewField', 'old-app-new-state': 'testOldAppNewState', 'old-app-new-major': 'testOldAppNewMajor', 'old-app-no-engine': 'testOldAppNoEngine' };
  for (const [step, name] of Object.entries(cases)) {
    assert.match(swift, new RegExp(`func ${name}\\(`), name);
    assert.match(ci, new RegExp(`- name: ${step}\\n\\s+run: swift test --package-path app --filter ClientTests/${name}\\b`), step);
  }
  assert.match(ci, /- name: old-app-newer-engine\n\s+run: node scripts\/compat\.mjs old-app-newer-engine/);
  assert.match(ci, /- name: contract-compat\n\s+run: node scripts\/compat\.mjs contract-compat/);
});
