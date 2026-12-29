// The contract between the app and the engine: each part has a schema, samples and facts that agree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTS, loadContract, checkPart, checkFacts, validate } from '../scripts/contract-lib.mjs';
import { runCheck } from '../scripts/contract.mjs';

const contract = loadContract();
const clone = () => structuredClone(contract);
const PLANTS = ['api_key = found text here', 'src/secrets/found.txt', 'C:\\private\\found.txt', 'a:b'];

for (const part of PARTS) {
  test(`contract-${part}: schema, samples and facts agree`, () => {
    assert.deepEqual(runCheck(`contract-${part}`), []);
  });

  test(`${part}: a found text or a path in any text field is refused`, () => {
    const names = Object.keys(contract.samples[part]);
    assert.ok(names.length > 0);
    let planted = 0;
    const plant = (v, set, name) => {
      if (typeof v === 'string') {
        for (const bad of PLANTS) {
          const c = clone();
          set(c.samples[part][name], bad);
          assert.ok(validate(c, part, c.samples[part][name]).length > 0, `${part}/${name}: ${JSON.stringify(bad)} was accepted`);
          planted += 1;
        }
      } else if (v && typeof v === 'object') {
        for (const k of Object.keys(v)) plant(v[k], (root, x) => set(root, x, k), name);
      }
    };
    for (const name of names) {
      const walk = (path, v) => {
        if (typeof v === 'string') plant(v, (root, x) => { let o = root; for (const k of path.slice(0, -1)) o = o[k]; o[path.at(-1)] = x; }, name);
        else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk([...path, k], v[k]);
      };
      walk([], contract.samples[part][name]);
    }
    assert.ok(planted > 0);
  });
}

test('a fact with no schema field fails its part', () => {
  const c = clone();
  c.facts.facts.push({ id: 'home.status.nothing', screen: 'home', schema: 'status', field: 'totals.nothing', shows: 'x' });
  assert.ok(checkPart(c, 'status').some((p) => /no schema field totals\.nothing/.test(p)));
});

test('a field with no sample fails its part', () => {
  const c = clone();
  for (const d of Object.values(c.samples.status)) for (const o of d.open_leaks) delete o.age_ms;
  const p = checkPart(c, 'status');
  assert.ok(p.some((x) => /field open_leaks\[\]\.age_ms has no sample/.test(x)));
});

test('a sample that does not match its schema fails its part', () => {
  const c = clone();
  c.samples.rules.full.private_list.state = 'maybe';
  assert.ok(checkPart(c, 'rules').some((x) => /sample full/.test(x)));
  const d = clone();
  d.samples.runs.full.extra = 1;
  assert.ok(checkPart(d, 'runs').some((x) => /not in the contract/.test(x)));
});

test('a missing sample name fails its part', () => {
  const c = clone();
  delete c.samples.error.internal_fault;
  assert.ok(checkPart(c, 'error').some((x) => /sample internal_fault is missing/.test(x)));
});

test('a screen with no facts fails the facts list', () => {
  const c = clone();
  c.facts.facts = c.facts.facts.filter((f) => f.screen !== 'rules');
  assert.ok(checkFacts(c).some((x) => /screen rules has no facts/.test(x)));
  assert.deepEqual(checkFacts(contract), []);
});

test('a free text field in a schema fails its part', () => {
  const c = clone();
  c.schemas.rules.properties.note = { type: 'string' };
  assert.ok(checkPart(c, 'rules').some((x) => /free text/.test(x)));
});

test('the totals of each sample add up, and a sum that does not fails', () => {
  const sums = [
    ['status', (d) => { d.totals.leaks_found += 1; }, /does not add up/],
    ['status', (d) => { d.totals.open_now += 1; }, /open_now/],
    ['repositories', (d) => { d.totals.repositories += 1; }, /totals\.repositories/],
    ['repositories', (d) => { d.totals.by_state[0].count += 1; }, /by_state/],
    ['runs', (d) => { d.runs[1].finds.total += 1; }, /does not add up/],
    ['report', (d) => { d.totals.total += 1; }, /does not add up/],
    ['report', (d) => { d.repositories_unreadable += 1; }, /repositories_unreadable/],
  ];
  for (const [part, change, re] of sums) {
    const c = clone();
    change(c.samples[part].full);
    assert.ok(checkPart(c, part).some((x) => re.test(x)), `${part}: ${re}`);
  }
});

test('unknown is null with a reason in every sample, never 0', () => {
  const s = contract.samples.status['no-record'];
  assert.equal(s.totals.runs, null);
  assert.equal(s.totals.unknown_reason, 'no_record');
  assert.equal(s.leaking_now.state, 'unknown');
  const r = contract.samples.repositories['unreadable-repo'].repositories.find((x) => x.state === 'unreadable');
  assert.equal(r.finds.total, null);
  assert.equal(r.last_check.value, null);
});

test('every answer carries the contract version, and the activity log is not in the contract', () => {
  for (const part of PARTS) for (const d of Object.values(contract.samples[part])) assert.deepEqual(d.contract_version, { major: 1, minor: 0 });
  assert.ok(!/activity/i.test(JSON.stringify(contract)));
});
