// The daily totals that arrive are the totals of the record, and nothing is sent without a yes. No test here opens a connection.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { send } from '../src/metrics.mjs';
import { NOW, home, recorder } from './metrics.mjs';

const sum = (sent, field) => sent.filter((s) => s.body.event === 'daily').reduce((n, s) => n + s.body.properties[field], 0);

test('a day with checks, finds and fixes arrives as the same totals', async () => {
  const r = recorder();
  const env = home({ since: 0 });
  assert.equal(await send('daily', {}, { env, now: NOW, fetchImpl: r.fetchImpl, platform: 'darwin' }), true);
  const p = r.sent[0].body.properties;
  // The record holds 3 checks, 2 new finds, 1 fix, 1 leak still open and 2 repositories.
  assert.deepEqual({ runs: p.runs, finds: p.finds, fixed: p.fixed, open: p.open_leaks, repos: p.repos_protected }, { runs: 3, finds: 2, fixed: 1, open: 1, repos: 2 });
});

test('a yes that names no time holds the whole record; a yes at a time holds only what came after', async () => {
  const whole = recorder(); const later = recorder();
  const a = home({ since: 0 }); const b = home({ since: NOW - 3600000 });
  const fs0 = fs.readFileSync(path.join(a.SPILLPROOF_HOME, 'metrics.json'), 'utf8');
  fs.writeFileSync(path.join(a.SPILLPROOF_HOME, 'metrics.json'), fs0.replace(/,"since":0/, ''));
  await send('daily', {}, { env: a, now: NOW, fetchImpl: whole.fetchImpl, platform: 'darwin' });
  await send('daily', {}, { env: b, now: NOW, fetchImpl: later.fetchImpl, platform: 'darwin' });
  assert.equal(sum(whole.sent, 'runs'), 3);
  assert.equal(sum(later.sent, 'runs'), 2);
});

test('nothing is sent when the person did not say yes', async () => {
  for (const on of [null, false]) {
    const r = recorder(); const env = home({ on });
    for (const kind of ['installed', 'daily']) assert.equal(await send(kind, {}, { env, now: NOW, fetchImpl: r.fetchImpl, platform: 'darwin' }), false);
    assert.equal(r.sent.length, 0);
  }
});

test('a day whose send failed is sent at the next check, with the same totals', async () => {
  const env = home({ since: 0 }); const r = recorder();
  const down = async () => { throw new Error('offline'); };
  const go = (fetchImpl, now) => send('daily', {}, { env, now, fetchImpl, platform: 'darwin' });
  await go(down, NOW);
  await go(r.fetchImpl, NOW + 1000);
  assert.equal(r.sent.length, 1);
  assert.equal(r.sent[0].body.properties.runs, 3);
  await go(r.fetchImpl, NOW + 2000);
  assert.equal(r.sent.length, 1, 'a taken day is not sent twice');
});

test('a server that refuses the event does not use up the day', async () => {
  const env = home({ since: 0 }); const r = recorder();
  const refuse = async () => ({ ok: false, status: 500 });
  await send('daily', {}, { env, now: NOW, fetchImpl: refuse, platform: 'darwin' });
  await send('daily', {}, { env, now: NOW + 1000, fetchImpl: r.fetchImpl, platform: 'darwin' });
  assert.equal(r.sent.length, 1);
});

test('a home with a yes but no record sends no row of zeros and keeps the day open', async () => {
  const env = home({ since: 0 }); const r = recorder();
  fs.rmSync(path.join(env.SPILLPROOF_HOME, 'activity.jsonl'));
  assert.equal(await send('daily', {}, { env, now: NOW, fetchImpl: r.fetchImpl, platform: 'darwin' }), false);
  assert.equal(r.sent.length, 0);
  assert.equal(fs.existsSync(path.join(env.SPILLPROOF_HOME, 'metrics-daily.json')), false);
});
