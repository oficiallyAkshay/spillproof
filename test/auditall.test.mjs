// --audit-all: the queue, the report file, a stop and go on, and a second report that downloads no unchanged release file.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runAll, entryOf, listRepositories } from '../src/auditall.mjs';
import { runAudit } from '../src/audit.mjs';
import { mk } from './helpers.mjs';

const tick = () => new Promise((r) => setImmediate(r));
const names = (n) => Array.from({ length: n }, (_, i) => `owner/repo-${i}`);
const fileIn = () => path.join(mk('report-'), 'report.json');
const load = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

test('with 65 repositories never more than 3 are read at once and all end with a state', async () => {
  const file = fileIn(); let now = 0; let open = 0; let peak = 0;
  const run = async (name) => { open++; peak = Math.max(peak, open); await tick(); await tick(); open--; return name.endsWith('-7') ? { findings: [{ rule: 'some-rule', where: 'x', count: 2 }], unreadable: [] } : { findings: [], unreadable: [] }; };
  const { report } = await runAll({ names: names(65), run, file, now: () => ++now });
  assert.equal(peak, 3);
  assert.equal(report.repositories.length, 65);
  assert.ok(report.repositories.every((r) => ['clean', 'leaking'].includes(r.state)));
  assert.deepEqual(report.repositories.find((r) => r.name.endsWith('-7')).rules, ['some-rule']);
  assert.equal(load(file).endedAt, report.endedAt);
  assert.ok(!fs.existsSync(`${file}.lock`));
});

test('a failed repository reads not-read with its reason and the others finish', async () => {
  const file = fileIn();
  const run = async (name) => { if (name.endsWith('-2')) throw new Error('the clone failed'); if (name.endsWith('-3')) return { findings: [], unreadable: [{ part: 'releases', why: 'GitHub did not answer' }] }; return { findings: [], unreadable: [] }; };
  const { report } = await runAll({ names: names(6), run, file });
  const by = (n) => report.repositories.find((r) => r.name.endsWith(n));
  assert.equal(by('-2').state, 'not-read'); assert.equal(by('-2').reason, 'the clone failed');
  assert.equal(by('-3').state, 'not-read'); assert.match(by('-3').reason, /did not answer/);
  assert.equal(report.repositories.filter((r) => r.state === 'clean').length, 4);
  assert.equal(entryOf({ findings: [], unreadable: [] }).state, 'clean');
});

test('a run stopped half way goes on without reading a finished repository again', async () => {
  const file = fileIn(); const list = names(8); const seen = [];
  const stop = new Error('stop');
  // The first run is cut after 4 repositories: the report keeps endedAt null.
  let n = 0;
  const first = runAll({ names: list, atOnce: 1, file, run: async (name) => { if (n++ >= 4) { throw stop; } seen.push(name); return { findings: [], unreadable: [] }; } });
  await first;
  const half = load(file);
  half.endedAt = null; half.repositories.forEach((r, i) => { if (i >= 4) Object.assign(r, { state: 'waiting', reason: null }); });
  fs.writeFileSync(file, JSON.stringify(half));
  const again = [];
  const { report } = await runAll({ names: list, file, run: async (name) => { again.push(name); return { findings: [], unreadable: [] }; } });
  assert.deepEqual(again.sort(), list.slice(4).sort());
  assert.ok(report.repositories.every((r) => r.state === 'clean'));
});

test('a second run at the same time joins the first and starts nothing', async () => {
  const file = fileIn(); let started = 0; let release;
  const gate = new Promise((r) => { release = r; });
  const a = runAll({ names: names(3), file, run: async () => { started++; await gate; return { findings: [], unreadable: [] }; } });
  await tick();
  const b = runAll({ names: names(3), file, run: async () => { started += 100; return { findings: [], unreadable: [] }; }, pid: process.pid + 1, joinPoll: 5, say: () => {} });
  // the lock names this process, which is alive: b joins
  await new Promise((r) => setTimeout(r, 30)); release();
  const [ra, rb] = await Promise.all([a, b]);
  assert.equal(started, 3); assert.equal(ra.joined, false); assert.equal(rb.joined, true); assert.ok(rb.report.endedAt);
});

test('when GitHub is at its limit the queue waits for the reset and goes on', async () => {
  const file = fileIn(); let t = 1000; const said = []; const waits = []; let limited = false;
  const run = async () => { if (!limited) { limited = true; return { rateLimit: 5000 }; } return { findings: [], unreadable: [] }; };
  const { report } = await runAll({ names: names(2), atOnce: 1, file, run, now: () => t, sleep: async (ms) => { waits.push(ms); t += ms; }, say: (l) => said.push(l) });
  assert.ok(said.some((l) => /limit is reached/.test(l)));
  assert.ok(waits.length > 0);
  assert.ok(report.repositories.every((r) => r.state === 'clean'));
});

test('the list leaves out forks and archived ones unless asked', () => {
  const items = [{ nameWithOwner: 'o/a' }, { nameWithOwner: 'o/f', isFork: true }, { nameWithOwner: 'o/z', isArchived: true }];
  const gh = () => ({ status: 0, stdout: JSON.stringify(items), stderr: '' });
  assert.deepEqual(listRepositories({ owner: 'o', gh }).names, ['o/a']);
  assert.deepEqual(listRepositories({ owner: 'o', gh, forks: true, archived: true }).names, ['o/a', 'o/f', 'o/z']);
});

// The release files: the second report downloads none that did not change; a changed private list reads them again.
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { GIT_ENV, sh } from './helpers.mjs';
const digestOf = (b) => `sha256:${crypto.createHash('sha256').update(b).digest('hex')}`;
test('a second report downloads no release file that did not change; a changed private list reads them again', () => {
  const src = mk('rel-src-'); sh(src, ['init', '-q', '-b', 'main']); fs.writeFileSync(path.join(src, 'a.txt'), 'one\n'); sh(src, ['add', '-A']); sh(src, ['commit', '-q', '-m', 'a'], { name: 'bot', email: 'bot@users.noreply.github.com' });
  const files = { 1: Buffer.from('first file'), 2: Buffer.from('second file') };
  const dir = mk('rel-find-');
  const go = (private_) => {
    const calls = [];
    const gh = (args) => ({ status: 0, stdout: args[2].includes('/releases?') ? JSON.stringify([1, 'v1', 'n', 'b', [[1, 'a.bin', digestOf(files[1])], [2, 'b.bin', digestOf(files[2])]]]) : '', stderr: '' });
    gh.bytes = (args) => { const id = args.at(-1).split('/').pop(); calls.push(id); return { status: 0, stdout: files[id] }; };
    const clone = (f, dest) => ({ status: spawnSync('git', ['clone', '-q', src, dest], { env: { ...GIT_ENV, PATH: process.env.PATH }, encoding: 'utf8' }).status });
    const res = runAudit({ target: 'o/r', opts: { privateListCommand: private_ }, gh, clone, fetchBytes: () => null, findingsDir: dir, env: { ...GIT_ENV, PATH: process.env.PATH } });
    return { calls, res };
  };
  const first = go(); assert.equal(first.calls.length, 2);
  const second = go(); assert.equal(second.calls.length, 0);
  const third = go('printf "madeupword\\n"'); assert.equal(third.calls.length, 2);
});
