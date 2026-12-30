// The anonymous numbers are off by default. With no answer, a saved no, DO_NOT_TRACK or CI, no event of any kind is sent and no
// background process is started. The command line runs here with a stand-in for the network, so nothing opens a connection.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { send, sendLater, askAtSetup, choiceOf, blocked } from '../src/metrics.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { mk } from './helpers.mjs';
import { GIT_ENV } from './git.mjs';
import { NOW, PROPS, home, recorder } from './metrics.mjs';

const CASES = {
  'no answer': () => home({ on: null }),
  'a saved no': () => home({ on: false }),
  'DO_NOT_TRACK': () => ({ ...home(), DO_NOT_TRACK: '1' }),
  'CI': () => ({ ...home(), CI: 'true' }),
  'GitHub Actions': () => ({ ...home(), GITHUB_ACTIONS: 'true' }),
};

for (const [name, make] of Object.entries(CASES)) {
  test(`${name}: no event is sent and none is started`, async () => {
    const env = make(); const r = recorder();
    for (const [kind, props] of Object.entries(PROPS)) {
      assert.equal(await send(kind, props, { env, now: NOW, fetchImpl: r.fetchImpl, platform: 'darwin' }), false, kind);
      assert.equal(sendLater(kind, props, { env }), false, kind);
    }
    assert.equal(r.sent.length, 0);
  });
}

test('under DO_NOT_TRACK or CI setup does not ask and saves nothing', () => {
  for (const extra of [{ DO_NOT_TRACK: '1' }, { CI: '1' }]) {
    const env = { ...home({ on: null }), ...extra };
    askAtSetup({ env, ask: () => assert.fail('asked'), say: () => assert.fail('spoke'), platform: 'darwin' });
    assert.equal(choiceOf(env), null);
  }
  assert.equal(blocked({ DO_NOT_TRACK: '0', CI: 'false' }), false);
});

// The command line, with fetch replaced in it and in every process it starts: each call is written to a file.
function cli() {
  const dir = mk('metrics-cli-');
  const log = path.join(dir, 'sent.jsonl'); const stub = path.join(dir, 'stub.mjs');
  fs.writeFileSync(stub, `import fs from 'node:fs';\nglobalThis.fetch = async (url, init) => { fs.appendFileSync(${JSON.stringify(log)}, init.body + '\\n'); };\n`);
  const env = { ...GIT_ENV, HOME: dir, SPILLPROOF_HOME: dir, GIT_CONFIG_GLOBAL: path.join(dir, 'gitconfig'), NODE_OPTIONS: `--import ${pathToFileURL(stub).href}` };
  const run = (args, extra = {}) => spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), ...args], { env: { ...env, ...extra }, encoding: 'utf8', input: '' });
  const events = () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  return { dir, env, run, events };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn) { for (let i = 0; i < 200 && !fn(); i += 1) await wait(50); return fn(); }

test('--metrics on and off save the choice, the first yes counts one install, and nothing else is a value', async () => {
  const c = cli();
  for (const v of ['off', 'on']) {
    const r = c.run(['--metrics', v]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, new RegExp(`^spillproof: anonymous numbers are ${v}\\.`));
    assert.equal(choiceOf(c.env).metrics, v === 'on');
  }
  assert.equal(c.run(['--metrics', 'maybe']).status, 2);
  assert.ok(await until(() => c.events().length === 1), 'one event');
  c.run(['--metrics', 'on']);
  await wait(300);
  assert.deepEqual(c.events().map((e) => e.event), ['installed']);
});

test('setup with no terminal asks nothing, saves nothing and sends nothing', async () => {
  const c = cli();
  const r = c.run(['--setup', '--private-list-command', 'echo word']);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout + r.stderr, /anonymous numbers/);
  assert.equal(choiceOf(c.env), null);
  await wait(300);
  assert.equal(c.events().length, 0);
});

test('a fault of a push is sent from a background process after a yes, and not before', async () => {
  const c = cli();
  fs.writeFileSync(path.join(c.dir, 'config.json'), '{bad');
  const push = () => c.run(['--push', c.dir], { SPILLPROOF_NO_ACTIVITY: '1' });
  assert.equal(push().status, 1);
  await wait(300);
  assert.equal(c.events().length, 0);
  c.run(['--metrics', 'on']);
  assert.equal(push().status, 1);
  const faults = () => c.events().filter((x) => x.event !== 'installed');
  assert.ok(await until(() => faults().length === 1), 'one event');
  const [e] = faults();
  assert.deepEqual([e.event, e.properties.class, e.properties.place], ['fault', 'settings', 'push:settings']);
});

test('the background record writer sends the daily counts after a yes', async () => {
  const c = cli();
  c.run(['--metrics', 'on']);
  const payload = JSON.stringify({ home: c.dir, dir: c.dir, step: 'push', result: 'passed', ms: 1, finds: [], places: [] });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'src', 'activity-write.mjs')], { env: { ...c.env, SPILLPROOF_ACTIVITY_PAYLOAD: payload }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const [e] = c.events().filter((x) => x.event !== 'installed');
  assert.deepEqual([e.event, e.properties.runs, e.properties.repos_protected], ['daily', 1, 1]);
});
