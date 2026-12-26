// The replay command: made-up repositories of the shapes everyday pushes have, replayed through the push screen. Every leak here is synthetic.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { sh, mk, TEST_CMD, OK_SET } from './helpers.mjs';
import { replayAll, replayPush, pushesOf, summary, keyOf } from '../scripts/replay.mjs';

const ZERO = '0'.repeat(40);
const IP = [10, 9, 8, 7].join('.');
const opts = { ...OK_SET, privateListCommand: TEST_CMD };
const repo = () => {
  const d = mk('replay-'); sh(d, ['init', '-q', '-b', 'main']);
  const w = (f, t) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); };
  const c = (m) => { sh(d, ['add', '-A', '-f']); sh(d, ['commit', '-q', '-m', m]); return sh(d, ['rev-parse', 'HEAD']).trim(); };
  const g = (...a) => sh(d, a).trim();
  w('README.md', '# project\n'); w('src/a.mjs', 'export const a = 1;\n'); c('first');
  return { d, w, c, g };
};
const run = (r, pushes, extra = {}) => replayAll(pushes.map((p) => ({ repo: 'made/up', pr: 1, dir: r.d, branch: 'feature', ...p })), { opts, min: { pushes: 1, merges: 0 }, ...extra });
const clean = (t) => { assert.equal(t.wrong, 0, summary(t).join('\n')); assert.equal(t.errors, 0); assert.deepEqual(t.refusals, []); };

test('a new branch, a second push and a merge of main read clean', () => {
  const r = repo();
  r.g('switch', '-q', '-c', 'feature'); r.w('src/b.mjs', 'export const b = 2;\n'); const one = r.c('b');
  r.g('switch', '-q', 'main'); r.w('src/m.mjs', 'export const m = 1;\n'); const m1 = r.c('main moves');
  r.g('switch', '-q', 'feature'); r.w('src/c.mjs', 'export const c = 3;\n'); const two = r.c('c');
  r.g('merge', '-q', '--no-edit', 'main'); const merged = r.g('rev-parse', 'HEAD');
  const t = run(r, [{ before: ZERO, after: one, main: r.g('rev-parse', 'main~1') }, { before: one, after: two, main: m1 }, { before: two, after: merged, main: m1 }]);
  clean(t); assert.equal(t.read, 3); assert.equal(t.merges, 1);
});

test('two merges of main in one branch read clean', () => {
  const r = repo();
  r.g('switch', '-q', '-c', 'feature'); r.w('src/b.mjs', 'export const b = 2;\n'); r.c('b');
  r.g('switch', '-q', 'main'); r.w('src/m1.mjs', 'export const m1 = 1;\n'); r.c('main one');
  r.g('switch', '-q', 'feature'); r.g('merge', '-q', '--no-edit', 'main'); const first = r.g('rev-parse', 'HEAD');
  r.g('switch', '-q', 'main'); r.w('src/m2.mjs', 'export const m2 = 1;\n'); const m2 = r.c('main two');
  r.g('switch', '-q', 'feature'); r.g('merge', '-q', '--no-edit', 'main'); const second = r.g('rev-parse', 'HEAD');
  const t = run(r, [{ before: ZERO, after: first, main: r.g('rev-parse', 'main~1') }, { before: first, after: second, main: m2 }]);
  clean(t); assert.equal(t.merges, 2);
});

test('a rebase and a force push read clean', () => {
  const r = repo();
  r.g('switch', '-q', '-c', 'feature'); r.w('src/b.mjs', 'export const b = 2;\n'); const old = r.c('b');
  r.g('switch', '-q', 'main'); r.w('src/m.mjs', 'export const m = 1;\n'); const m = r.c('main moves');
  r.g('switch', '-q', 'feature'); r.g('rebase', '-q', 'main'); const after = r.g('rev-parse', 'HEAD');
  assert.notEqual(old, after);
  clean(run(r, [{ before: old, after, main: m }]));
});

test('a squash that main took does not block a branch carrying the same lines', () => {
  const r = repo();
  r.g('switch', '-q', '-c', 'feature'); r.w('src/net.mjs', `export const host = '${IP}';\n`); const tip = r.c('add host');
  r.g('switch', '-q', 'main'); r.w('src/net.mjs', `export const host = '${IP}';\n`); const m = r.c('squash of the branch');
  clean(run(r, [{ before: ZERO, after: tip, main: m }]));
});

test('a branch cut from an old main, a rename, a large file and a delete read clean', () => {
  const r = repo();
  r.g('switch', '-q', '-c', 'feature');
  r.g('mv', 'src/a.mjs', 'src/renamed.mjs'); r.w('data/big.txt', 'x'.repeat((1 << 20) + 10)); r.g('rm', '-q', 'README.md');
  // The tip is dated an hour ahead, so main's two later commits always count as main at the time of the push, however the clock ticks.
  sh(r.d, ['add', '-A', '-f']); sh(r.d, ['commit', '-q', '-m', 'rename, big, delete'], undefined, { GIT_COMMITTER_DATE: new Date(Date.now() + 3600e3).toISOString() }); const tip = r.g('rev-parse', 'HEAD');
  r.g('switch', '-q', 'main'); r.w('src/m.mjs', 'export const m = 1;\n'); r.c('main one'); r.w('src/n.mjs', 'export const n = 1;\n'); const m = r.c('main two');
  const pushes = pushesOf(r.d, { repo: 'made/up', number: 2, baseRef: 'main', headSha: tip });
  assert.equal(pushes.length, 1);
  const tags = new Set(pushes[0].tags);
  for (const x of ['new-branch', 'old-main', 'rename', 'large-file', 'delete']) assert.ok(tags.has(x), `${x} in ${[...tags]}`);
  const t = replayAll(pushes, { opts, min: { pushes: 1, merges: 0 } });
  clean(t); assert.equal(t.shapes['old-main'], 1); assert.ok(m);
});

test('a real leak is refused and counts only when two readers call it real', () => {
  const r = repo();
  r.g('switch', '-q', '-c', 'feature'); r.w('src/net.mjs', `export const host = '${IP}';\n`); const tip = r.c('add host');
  const p = { before: ZERO, after: tip, main: r.g('rev-parse', 'main') };
  const t0 = run(r, [p]);
  assert.equal(t0.unjudged, 1); assert.equal(t0.ok, false);
  const k = keyOf('made/up', 1, { rule: 'private-ip', file: `history:${tip.slice(0, 8)}:src/net.mjs`, line: 1 });
  const both = run(r, [p], { judged: new Map([[k, 'real']]), reviewed: new Map([[k, 'real']]) });
  assert.equal(both.real, 1); assert.equal(both.wrong, 0); assert.equal(both.ok, true);
  const dispute = run(r, [p], { judged: new Map([[k, 'real']]), reviewed: new Map([[k, 'wrong']]) });
  assert.equal(dispute.wrong, 1); assert.equal(dispute.real, 0); assert.equal(dispute.ok, false);
});

test('the run fails when the list is missing, a push errors, or too few pushes were read', () => {
  const r = repo();
  r.g('switch', '-q', '-c', 'feature'); r.w('src/b.mjs', 'export const b = 2;\n'); const tip = r.c('b');
  const p = { repo: 'made/up', pr: 1, dir: r.d, branch: 'feature', before: ZERO, after: tip, main: r.g('rev-parse', 'main') };
  const env = { ...process.env }; delete env.SPILLPROOF_PRIVATE_LIST_COMMAND;
  const noList = replayAll([p], { opts: { ...OK_SET }, env, min: { pushes: 1, merges: 0 } });
  assert.equal(noList.ok, false); assert.match(noList.problems.join(), /private list is not loaded/); assert.equal(noList.read, 0);
  const bad = replayAll([{ ...p, after: 'f'.repeat(40) }], { opts, min: { pushes: 1, merges: 0 } });
  assert.equal(bad.read, 0); assert.equal(bad.errors, 1); assert.equal(bad.wrong, 0); assert.equal(bad.ok, false);
  const few = replayAll([p], { opts, min: { pushes: 500, merges: 100 } });
  assert.equal(few.read, 1); assert.equal(few.ok, false); assert.match(few.problems.join(), /only 1 pushes read/);
  assert.ok(replayPush && summary(few).includes('FAIL'));
});

test('a branch pushed again after its first pull request merged, with one ordinary commit that holds all of main, reads clean', () => {
  const r = repo();
  r.g('switch', '-q', '-c', 'feature');
  r.g('switch', '-q', 'main');
  const net = Array.from({ length: 30 }, (_, i) => `export const h${i} = '10.9.8.${i + 1}';`).join('\n') + '\n';
  r.w('src/net.mjs', net); r.w('src/old.mjs', `export const o = '${IP}';\n`); const m = r.c('main grows');
  r.g('switch', '-q', 'feature');
  r.w('src/net.mjs', net); r.w('src/moved/old.mjs', `export const o = '${IP}';\n`); const tip = r.c('bring main in');
  clean(run(r, [{ before: ZERO, after: tip, main: m }]));
});
