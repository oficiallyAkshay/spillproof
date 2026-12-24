// Off, no answer, DO_NOT_TRACK and CI each send nothing; only an explicit yes sends, once a day.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mk } from './metrics-helpers.mjs';
import { maybeSendDaily, maybeSendInstalled, setChoice, eventFault } from '../src/metrics.mjs';

const NOW = new Date('2026-12-24T12:00:00Z');
const REC = '{"v":1,"at":"2026-12-23T09:00:00Z","step":"commit","result":"passed","finds":[{"id":"h","rule":"r","state":"new"}]}\n';
function home(choice) {
  const h = mk(); const env = { HOME: h };
  fs.mkdirSync(path.join(h, '.spillproof'));
  fs.writeFileSync(path.join(h, '.spillproof', 'activity.jsonl'), REC);
  if (choice) setChoice(choice, env);
  return env;
}
const run = (env) => { const sent = []; const d = maybeSendDaily({ env, now: NOW, key: 'k', send: (e) => { sent.push(e); return true; } }); const i = maybeSendInstalled({ env, now: NOW, key: 'k', send: (e) => { sent.push(e); return true; } }); return { sent, d, i }; };

test('no answer sends nothing', () => assert.equal(run(home(null)).sent.length, 0));
test('off sends nothing', () => assert.equal(run(home('off')).sent.length, 0));
for (const v of ['1', 'true']) test(`DO_NOT_TRACK=${v} sends nothing, though on`, () => assert.equal(run({ ...home('on'), DO_NOT_TRACK: v }).sent.length, 0));
for (const v of ['CI', 'GITHUB_ACTIONS']) test(`${v} sends nothing, though on`, () => assert.equal(run({ ...home('on'), [v]: 'true' }).sent.length, 0));
test('no project key sends nothing', () => assert.equal(maybeSendDaily({ env: home('on'), now: NOW, key: '', send: () => assert.fail('sent') }), null));
test('on sends one valid daily event, then none the same day', () => {
  const env = home('on');
  const a = run(env);
  assert.equal(a.sent.length, 2);
  for (const e of a.sent) assert.equal(eventFault(e), null);
  assert.deepEqual(a.d.properties.runs, 1);
  assert.equal(maybeSendDaily({ env, now: NOW, key: 'k', send: () => assert.fail('sent twice') }), null);
});
test('a send that fails to start never throws', () => assert.equal(maybeSendDaily({ env: home('on'), now: NOW, key: 'k', send: () => { throw new Error('x'); } }), null));
