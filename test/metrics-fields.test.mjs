// An event has exactly the listed fields; any other field, a repeated id, or a person/place switch left on fails.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEvent, eventFault, totalsFrom, exampleText } from '../src/metrics.mjs';

const T = { runs: 3, finds: 2, fixed: 1, open_leaks: 1 };
const ev = (n = 'daily', o = {}) => buildEvent(n, { totals: T, key: 'k', ...o });

test('both events pass the list', () => { assert.equal(eventFault(ev('installed')), null); assert.equal(eventFault(ev('daily')), null); });
for (const [where, mut] of [
  ['top', (e) => { e.email = 'x'; }], ['property', (e) => { e.properties.repo = 'x'; }], ['ip', (e) => { e.properties.$ip = '1.2.3.4'; }],
  ['person', (e) => { e.properties.$process_person_profile = true; }], ['place', (e) => { e.properties.$geoip_disable = false; }],
  ['exact time', (e) => { e.timestamp = '2026-12-24T10:11:12Z'; }], ['kept id', (e) => { e.distinct_id = 'install-1'; }],
  ['system', (e) => { e.properties.system = 'windows'; }], ['count', (e) => { e.properties.runs = 'many'; }], ['missing', (e) => { delete e.properties.fixed; }],
]) test(`a daily event with a bad ${where} is refused`, () => { const e = ev(); mut(e); assert.ok(eventFault(e)); });
test('an installed event carries no totals', () => { const e = ev('installed'); e.properties.runs = 1; assert.ok(eventFault(e)); });
test('every event gets a new id, so two cannot be joined', () => {
  const ids = new Set(Array.from({ length: 50 }, () => ev().distinct_id));
  assert.equal(ids.size, 50);
});
test('totals come from the local record, days before today only', () => {
  const L = (at, ...st) => JSON.stringify({ v: 1, at, step: 'commit', result: 'passed', finds: st.map((state) => ({ id: 'h', rule: 'r', state })) });
  const rec = [L('2026-12-22T09:00:00Z', 'new', 'new', 'open', 'fixed'), 'junk', L('2026-12-23T09:00:00Z', 'new', 'fixed', 'fixed', 'open'), L('2026-12-24T01:00:00Z', 'new', 'new', 'new')].join('\n');
  assert.deepEqual(totalsFrom(rec, { after: '', before: '2026-12-24' }).totals, { runs: 2, finds: 3, fixed: 3, open_leaks: 2 });
  assert.equal(totalsFrom(rec, { after: '2026-12-22', before: '2026-12-24' }).totals.runs, 1);
});
test('the text shown to the person is the event itself', () => { assert.match(exampleText(), /"\$geoip_disable": true/); });
