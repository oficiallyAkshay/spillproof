// The step that runs the replay for each open pull request and posts the `replay` status on the exact head commit.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { wanted, replayCommit } from '../scripts/replay-watch.mjs';

const A = 'a'.repeat(40); const B = 'b'.repeat(40); const C = 'c'.repeat(40);
const tree = (writer) => () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'rw-'));
  if (writer !== null) { fs.mkdirSync(path.join(d, 'scripts')); fs.writeFileSync(path.join(d, 'scripts', 'replay.mjs'), writer); }
  return d;
};
// A fake GitHub: records the posted states and answers the status read.
const fakeGh = (initial = {}) => {
  const state = { ...initial }; const posts = [];
  const run = (args) => {
    if (args[0] === 'api' && args.includes('-X')) { const sha = args[3].match(/([0-9a-f]{40})/)[1]; const st = args.find((x) => x.startsWith('state=')).slice(6); state[sha] = st; posts.push([sha, st]); return ''; }
    if (args[0] === 'api') { const sha = args[1].match(/([0-9a-f]{40})/)[1]; return JSON.stringify({ statuses: state[sha] ? [{ context: 'replay', state: state[sha] }] : [] }); }
    if (args.includes('open')) return JSON.stringify([{ number: 5, headRefOid: A }, { number: 6, headRefOid: B }]);
    return JSON.stringify([{ number: 4, mergeCommit: { oid: C } }, { number: 3, mergeCommit: { oid: B } }]);
  };
  return { run, posts, state };
};

test('it wants open heads and merged commits with no finished replay, once each', () => {
  const g = fakeGh({ [B]: 'success' });
  assert.deepEqual(wanted('own/r', { run: g.run }).map((w) => w.sha), [A, C]);
});
test('with no catch-up it wants the open heads only and never lists merged changes', () => {
  const g = fakeGh();
  const calls = [];
  const run = (args) => { calls.push(args.join(' ')); return g.run(args); };
  assert.deepEqual(wanted('own/r', { catchUp: 0, run }).map((w) => w.sha), [A, B]);
  assert.ok(!calls.some((c) => c.includes('merged')));
});
test('a pending status is not finished, so the commit is read again', () => {
  const g = fakeGh({ [A]: 'pending' });
  assert.ok(wanted('own/r', { run: g.run }).some((w) => w.sha === A));
});
test('pending first, then the writer decides: success only when it posted success and exited 0', () => {
  const g = fakeGh();
  const r = replayCommit('own/r', A, { checkout: tree('--post'), exec: () => { g.state[A] = 'success'; return 0; }, run: g.run });
  assert.equal(r, 'success');
  assert.deepEqual(g.posts.map((p) => p[1]), ['pending']);
});
test('a crashed writer, a failed run or a writer that left pending ends as failure, never success', () => {
  for (const exec of [() => 1, () => { throw new Error('x'); }, () => 0]) {
    const g = fakeGh();
    assert.equal(replayCommit('own/r', A, { checkout: tree('--post'), exec, run: g.run }), 'failure');
    assert.deepEqual(g.posts.map((p) => p[1]), ['pending', 'failure']);
  }
  const g = fakeGh();
  assert.equal(replayCommit('own/r', A, { checkout: tree('--post'), exec: () => { g.state[A] = 'success'; return 1; }, run: g.run }), 'failure');
});
test('a commit with no replay writer cannot be replayed and gets no status', () => {
  for (const w of [null, 'nothing here']) {
    const g = fakeGh();
    assert.equal(replayCommit('own/r', A, { checkout: tree(w), exec: () => 0, run: g.run }), 'cannot');
    assert.equal(g.posts.length, 0);
  }
  assert.throws(() => replayCommit('own/r', 'abc', { checkout: tree(null), exec: () => 0 }), /40-character/);
});
