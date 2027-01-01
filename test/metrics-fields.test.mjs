// The anonymous numbers hold only the fields their list names: no repository, rule, path, word, message or machine, and no id that
// repeats. The guide lists every field, and this test compares it with the code. Nothing here opens a connection.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { EVENTS, COMMON, KEY, clean, buildEvent, send, askAtSetup, choiceOf, question, versionOf, CLASSES, PLACES } from '../src/metrics.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { NOW, REPOS, PROPS, home, recorder } from './metrics.mjs';
import { mk } from './helpers.mjs';
import { git } from './git.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const WANT = {
  installed: [],
  daily: ['runs', 'finds', 'fixed', 'open_leaks', 'repos_protected', 'diag_schema'],
  fault: ['class', 'place'],
};
const SHARED = ['product', 'version', 'system', '$process_person_profile', '$geoip_disable'];

async function all(env) {
  const r = recorder();
  for (const [kind, props] of Object.entries(PROPS)) assert.equal(await send(kind, props, { env, now: NOW, fetchImpl: r.fetchImpl, platform: 'darwin' }), true, kind);
  return r.sent;
}

test('the events and fields are the listed ones and no others', () => {
  assert.deepEqual(Object.keys(EVENTS), Object.keys(WANT));
  assert.deepEqual(Object.keys(COMMON), SHARED);
  for (const [name, fields] of Object.entries(WANT)) assert.deepEqual(Object.keys(EVENTS[name]), fields, name);
});

test('no sent event holds a field outside its list, a repository name, a rule or a path', async () => {
  const env = home();
  const sent = await all(env);
  assert.equal(sent.length, 3);
  for (const { url, body } of sent) {
    assert.equal(url, 'https://us.i.posthog.com/i/v0/e/');
    assert.deepEqual(Object.keys(body).sort(), ['api_key', 'distinct_id', 'event', 'properties', 'timestamp']);
    assert.equal(body.api_key, KEY);
    assert.deepEqual(Object.keys(body.properties).sort(), [...SHARED, ...WANT[body.event]].sort(), body.event);
    assert.equal(body.timestamp, '2026-03-10T00:00:00.000Z');
    assert.equal(body.properties.system, 'mac');
    assert.match(body.distinct_id, UUID);
    const text = JSON.stringify(body);
    for (const word of [...REPOS, 'acme-co', 'secret-plans', 'other-thing', 'private-word', 'private-ip', 'build-box', env.SPILLPROOF_HOME]) assert.ok(!text.includes(word), `${body.event} holds ${word}`);
  }
});

test('the daily counts are numbers of the record: since the yes, what is open and how many repositories', async () => {
  const daily = (await all(home())).find((s) => s.body.event === 'daily').body.properties;
  const { runs, finds, fixed, open_leaks: open, repos_protected: repos } = daily;
  assert.deepEqual({ runs, finds, fixed, open, repos }, { runs: 2, finds: 1, fixed: 1, open: 1, repos: 2 });
});

test('a field or a value that is not on the list is dropped', () => {
  const extra = { repository: REPOS[0], rule: 'private-word', message: 'x', runs: REPOS[0], finds: -1, fixed: 2, class: REPOS[0], place: '/etc/x', product: 'other' };
  assert.deepEqual(clean('daily', extra), { fixed: 2 });
  assert.deepEqual(clean('fault', extra), {});
  assert.equal(clean('other', extra), null);
  assert.equal(buildEvent('other'), null);
});

test('a fault with a cause or a place outside the lists is not sent', async () => {
  const r = recorder();
  for (const props of [{ class: REPOS[0], place: PLACES[0] }, { class: CLASSES[0], place: 'src/push.mjs:12' }]) assert.equal(await send('fault', props, { env: home(), now: NOW, fetchImpl: r.fetchImpl }), false);
  assert.equal(r.sent.length, 0);
});

test('every event has a new random id', async () => {
  const ids = [];
  for (let i = 0; i < 5; i += 1) ids.push(...(await all(home())).map((s) => s.body.distinct_id));
  assert.equal(new Set(ids).size, ids.length);
});

test('installed goes once, daily at most once a day, a fault at most once an hour for each cause', async () => {
  const env = home(); const r = recorder();
  const go = (kind, props, now) => send(kind, props, { env, now, fetchImpl: r.fetchImpl, platform: 'linux' });
  assert.deepEqual([await go('installed', {}, NOW), await go('installed', {}, NOW + 86400000 * 30)], [true, false]);
  assert.deepEqual([await go('daily', {}, NOW), await go('daily', {}, NOW + 3600000)], [true, false]);
  fs.appendFileSync(path.join(env.SPILLPROOF_HOME, 'activity.jsonl'), `${JSON.stringify({ v: 1, at: new Date(NOW + 43200000).toISOString(), machine: 'build-box', repository: REPOS[1], public: null, step: 'push', agent: null, result: 'passed', ms: 5, finds: [] })}\n`);
  assert.equal(await go('daily', {}, NOW + 86400000), true);
  const remote = PROPS.fault; const list = { class: 'private-list', place: 'push:list' };
  assert.deepEqual([await go('fault', remote, NOW), await go('fault', remote, NOW + 3599999), await go('fault', list, NOW + 1), await go('fault', remote, NOW + 3600000)], [true, false, true, true]);
  assert.equal(r.sent.at(-1).body.properties.system, 'linux');
});

test('a send that fails is dropped without an error, with a short limit', async () => {
  let signal;
  const ok = await send('installed', {}, { env: home(), now: NOW, fetchImpl: async (url, init) => { signal = init.signal; throw new Error('offline'); } });
  assert.equal(ok, true);
  assert.ok(signal instanceof AbortSignal);
});

test('setup shows the events as they are sent, asks once, and only a yes turns the numbers on', () => {
  for (const [answer, on] of [[true, true], [false, false], [undefined, false]]) {
    const env = home({ on: null }); const said = []; const later = []; let asked = 0;
    const go = () => askAtSetup({ env, ask: () => { asked += 1; return answer; }, say: (l) => said.push(l), later: (kind) => later.push(kind), platform: 'darwin' });
    go(); go();
    assert.equal(asked, 1);
    assert.equal(choiceOf(env).metrics, on);
    assert.deepEqual(later, on ? ['installed'] : []);
  }
  const shown = question({ now: NOW, platform: 'darwin' }).split('\n').filter((l) => l.startsWith('  {')).map((l) => JSON.parse(l));
  assert.deepEqual(shown.map((e) => e.event), Object.keys(WANT));
  for (const e of shown) {
    const { distinct_id: id, ...rest } = buildEvent(e.event, e.properties, { now: NOW, platform: 'darwin' });
    assert.deepEqual(e, { ...rest, distinct_id: '<new random id for each event>' });
    assert.match(id, UUID);
  }
});

test('the guide lists every event and every field, as the code has them', () => {
  const guide = fs.readFileSync(path.join(ROOT, 'docs', 'guide.md'), 'utf8');
  const block = guide.split('<!-- metrics:begin -->')[1].split('<!-- metrics:end -->')[0];
  const rows = [...block.matchAll(/^\| `([^`]+)` \| `([^`]+)` \|/gm)].map((m) => `${m[1]} ${m[2]}`);
  const code = [...SHARED.map((f) => `every event ${f}`), ...Object.entries(EVENTS).flatMap(([name, fields]) => Object.keys(fields).map((f) => `${name} ${f}`))];
  assert.deepEqual(rows.sort(), code.sort());
  for (const name of Object.keys(EVENTS)) assert.ok(block.includes(`\`${name}\``), name);
  for (const v of [...CLASSES, ...PLACES]) assert.ok(block.includes(`\`${v}\``), v);
});

test('the version is the release: from package.json in the npm package, from the newest release tag in a git copy', () => {
  const dir = mk('metrics-version-');
  fs.writeFileSync(path.join(dir, 'package.json'), '{"version":"0.3.1"}');
  assert.equal(versionOf(dir), '0.3.1');
  git(dir, ['init', '-q']);
  git(dir, ['commit', '-q', '--allow-empty', '-m', 'one']);
  assert.equal(versionOf(dir), '0.0.0');
  git(dir, ['tag', 'v0.3.19']);
  git(dir, ['commit', '-q', '--allow-empty', '-m', 'two']);
  assert.equal(versionOf(dir), '0.3.19');
});
