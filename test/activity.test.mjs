// The local activity record: what each check wrote, how a fix is read, and what is never in the file. Every leak here is synthetic.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { installHook } from '../src/hookinstall.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { writeActivity, recordActivity, detectAgent, placeOf } from '../src/activity.mjs';
import { mk, sh, GIT_ENV, TEST_CMD, OK_ID } from './helpers.mjs';
import { PRIVATE_WORD } from './plants.mjs';

process.env.GIT_CONFIG_GLOBAL = '/dev/null'; process.env.GIT_CONFIG_NOSYSTEM = '1';
for (const k of Object.keys(process.env)) if (/^GIT_CONFIG_(COUNT|KEY_|VALUE_)/.test(k)) delete process.env[k];
const BIN = path.join(ROOT, 'bin', 'spillproof.mjs');
const SECRET_FILE = 'src/quietfile.mjs';
const write = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
const commit = (dir, msg, extra = []) => { sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', ...extra, '-m', msg]); };
const lines = (home) => fs.readFileSync(path.join(home, 'activity.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

function world() {
  const base = mk('act-');
  const remote = path.join(base, 'remote.git'); sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const seed = path.join(base, 'seed'); fs.mkdirSync(seed); sh(seed, ['init', '-q', '-b', 'main']);
  write(seed, 'README.md', '# project\n'); commit(seed, 'first'); sh(seed, ['push', '-q', remote, 'main']);
  const work = path.join(base, 'work'); sh(base, ['clone', '-q', remote, work]);
  const inst = installHook(work); assert.ok(inst.ok, inst.message);
  const home = mk('act-home-');
  const env = { ...GIT_ENV, HOME: mk('act-user-'), SPILLPROOF_HOME: home, SPILLPROOF_ACTIVITY_SYNC: '1', SPILLPROOF_CLI: BIN, SPILLPROOF_PRIVATE_LIST_COMMAND: TEST_CMD, SPILLPROOF_FINDINGS_DIR: mk('find-'), GIT_AUTHOR_NAME: OK_ID.name, GIT_AUTHOR_EMAIL: OK_ID.email };
  const push = (extra = {}) => spawnSync('git', ['push', 'origin', 'feature'], { cwd: work, env: { ...env, ...extra }, encoding: 'utf8' });
  return { work, home, push };
}

test('a refused push, then a clean one by an agent, reads as one find fixed by the agent', () => {
  const w = world();
  sh(w.work, ['switch', '-q', '-c', 'feature']);
  write(w.work, SECRET_FILE, `export const name = '${PRIVATE_WORD}';\n`); commit(w.work, 'add file');
  const a = w.push(); assert.notEqual(a.status, 0, a.stderr);
  write(w.work, SECRET_FILE, 'export const name = "none";\n'); commit(w.work, 'add file', ['--amend']);
  const b = w.push({ CLAUDECODE: '1' }); assert.equal(b.status, 0, b.stderr);
  const [one, two] = lines(w.home);
  assert.deepEqual([one.step, one.result, one.agent, one.v], ['push', 'refused', null, 1]);
  assert.equal(one.finds.length, 1); assert.deepEqual([one.finds[0].rule, one.finds[0].state, one.finds[0].fixedBy], ['private-word', 'new', null]);
  assert.deepEqual([two.step, two.result, two.agent], ['push', 'passed', 'claude-code']);
  assert.equal(two.finds.length, 1);
  assert.deepEqual([two.finds[0].id, two.finds[0].state, two.finds[0].fixedBy], [one.finds[0].id, 'fixed', 'agent']);
  for (const k of ['at', 'machine', 'repository']) assert.ok(typeof one[k] === 'string' && one[k], k);
  assert.ok(Number.isFinite(one.ms) && 'public' in one);
  // No found text, word or file name anywhere in the record, and the file is for this user only.
  const raw = fs.readFileSync(path.join(w.home, 'activity.jsonl'), 'utf8');
  for (const bad of [PRIVATE_WORD, 'quietfile', 'src/']) assert.ok(!raw.toLowerCase().includes(bad), `the record holds "${bad}"`);
  assert.equal(fs.statSync(path.join(w.home, 'activity.jsonl')).mode & 0o777, 0o600);
});

const P = (o) => ({ home: o.home, dir: o.dir, url: 'https://example.invalid/team/proj.git', step: 'push', result: 'refused', ms: 5, finds: [], places: [], ...o });

test('the same find is open on a second refusal, a person fixes it without an agent, an unread place stays open', () => {
  const home = mk('act-h-'); const dir = mk('act-d-');
  const leak = { rule: 'private-word', place: 'history:abcd1234:a.mjs' };
  writeActivity(P({ home, dir, finds: [leak] }));
  writeActivity(P({ home, dir, finds: [{ ...leak, place: 'history:ffff0000:a.mjs' }] })); // the commit changed, the place did not
  writeActivity(P({ home, dir, result: 'passed', places: ['b.mjs'] })); // another file only: nothing known about a.mjs
  writeActivity(P({ home, dir, result: 'passed', places: ['a.mjs'] }));
  const e = lines(home);
  assert.deepEqual(e.map((x) => x.finds.map((f) => f.state)), [['new'], ['open'], [], ['fixed']]);
  assert.equal(e[3].finds[0].fixedBy, 'person');
  assert.equal(e[0].finds[0].id, e[1].finds[0].id);
  writeActivity(P({ home, dir, result: 'passed', places: ['a.mjs'] }));
  assert.deepEqual(lines(home)[4].finds, []); // fixed once only
});

test('an audit adds its open finds, and a fix it sees has no known fixer', () => {
  const home = mk('act-h-'); const dir = mk('act-d-');
  sh(dir, ['init', '-q', '-b', 'main']); write(dir, 'a.mjs', 'x\n'); commit(dir, 'a');
  writeActivity(P({ home, dir, step: 'audit', finds: [{ rule: 'private-ip', place: 'a.mjs' }] }));
  writeActivity(P({ home, dir, step: 'audit', result: 'passed', readAll: true }));
  const e = lines(home);
  assert.deepEqual([e[0].finds[0].state, e[1].finds[0].state, e[1].finds[0].fixedBy], ['new', 'fixed', null]);
});

test('records older than 90 days are dropped, and the key stays on this machine, mode 600', () => {
  const home = mk('act-h-'); const dir = mk('act-d-');
  const day = 86400000; const t = Date.now();
  writeActivity(P({ home, dir, finds: [{ rule: 'r', place: 'a' }] }), t - 100 * day);
  writeActivity(P({ home, dir, result: 'passed' }), t);
  assert.equal(lines(home).length, 1);
  assert.equal(fs.statSync(path.join(home, 'activity.key')).mode & 0o777, 0o600);
});

test('agents are named from the environment, and places lose the commit', () => {
  assert.equal(detectAgent({ CLAUDECODE: '1' }), 'claude-code');
  assert.equal(detectAgent({ SPILLPROOF_AGENT: 'my-agent' }), 'my-agent');
  assert.equal(detectAgent({}), null);
  assert.equal(placeOf('history:0123abcd:src/a.mjs'), 'src/a.mjs');
  assert.equal(placeOf('commit:0123abcd'), 'commit-message');
});

test('the record is written in the background, costs a push under 50 ms, and a record that cannot be written is silent', async () => {
  const home = mk('act-bg-'); const env = { ...process.env, SPILLPROOF_HOME: home, SPILLPROOF_NO_ACTIVITY: '', SPILLPROOF_ACTIVITY_SYNC: '' };
  const args = { dir: mk('act-d-'), step: 'push', result: 'passed', ms: 3, finds: [], places: ['a.mjs'] };
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 5; i++) recordActivity(args, { env });
  const each = Number(process.hrtime.bigint() - t0) / 1e6 / 5;
  assert.ok(each < 50, `${each} ms for each record`);
  const until = Date.now() + 15000;
  while (Date.now() < until && !(fs.existsSync(path.join(home, 'activity.jsonl')) && lines(home).length === 5)) await new Promise((r) => setTimeout(r, 50));
  assert.equal(lines(home).length, 5);
  const file = path.join(mk('act-f-'), 'afile'); fs.writeFileSync(file, 'x');
  assert.doesNotThrow(() => recordActivity(args, { env: { ...env, SPILLPROOF_HOME: file, SPILLPROOF_ACTIVITY_SYNC: '1' } }));
});

test('each push record holds the time of each part as numbers, and no word or file name', () => {
  const w = world();
  sh(w.work, ['switch', '-q', '-c', 'feature']);
  write(w.work, 'src/partsfile.mjs', 'export const n = 1;\n'); commit(w.work, 'add file');
  const r = w.push(); assert.equal(r.status, 0, r.stderr);
  const [rec] = lines(w.home);
  assert.ok(rec.parts && typeof rec.parts === 'object', 'no parts in the record');
  for (const k of ['remote', 'read', 'gitleaks', 'texts', 'scan', 'starts', 'commits']) assert.ok(Number.isFinite(rec.parts[k]) && rec.parts[k] >= 0, `part ${k}`);
  assert.ok(rec.parts.remote > 0 && rec.parts.gitleaks > 0, JSON.stringify(rec.parts));
  for (const v of Object.values(rec.parts)) assert.equal(typeof v, 'number');
  assert.ok(!fs.readFileSync(path.join(w.home, 'activity.jsonl'), 'utf8').includes('partsfile'));
});

test('cleanParts keeps only the named numbers', async () => {
  const { cleanParts } = await import('../src/timing.mjs');
  assert.deepEqual(cleanParts({ list: 12.6, remote: 3, extra: 9, read: 'x', gitleaks: -1, waits: 1 }), { list: 13, remote: 3, waits: 1 });
  assert.equal(cleanParts({ other: 1 }), undefined);
  assert.equal(cleanParts(null), undefined);
});

test('two writers at once, with a prune under way, lose no line', async () => {
  const { spawn } = await import('node:child_process');
  const home = mk('act-race-');
  const old = new Date(Date.now() - 200 * 86400000).toISOString();
  // Old lines, and a junk line before each write, make every write a prune (a rewrite of the file): the case a plain append used to race with.
  fs.writeFileSync(path.join(home, 'activity.jsonl'), Array.from({ length: 300 }, (_, i) => JSON.stringify({ v: 1, at: old, repository: 'x/old', step: 'push', result: 'passed', finds: [], i })).join('\n') + '\n');
  const mod = path.join(ROOT, 'src', 'activity.mjs');
  const code = `import(${JSON.stringify(mod)}).then((m) => { for (let i = 0; i < 40; i++) { process.getBuiltinModule('node:fs').appendFileSync(${JSON.stringify(path.join(home, 'activity.jsonl'))}, 'junk\\n'); m.writeActivity({ home: ${JSON.stringify(home)}, dir: '', url: 'https://example.invalid/team/' + process.argv[1] + '.git', step: 'push', result: 'passed', ms: i, finds: [], places: [] }); } });`;
  const run = (name) => new Promise((resolve) => { const c = spawn(process.execPath, ['--input-type=module', '-e', code, name], { stdio: 'ignore' }); c.on('close', resolve); });
  await Promise.all([run('one'), run('two'), run('three')]);
  const got = lines(home);
  for (const r of ['team/one', 'team/two', 'team/three']) assert.equal(got.filter((e) => e.repository === r).length, 40, `${r} lost a line`);
  assert.equal(got.filter((e) => e.repository === 'x/old').length, 0, 'the old lines are pruned');
  assert.ok(!fs.existsSync(path.join(home, 'activity.lock')), 'the lock is released');
});
