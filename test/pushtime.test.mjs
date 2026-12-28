// The CI step push-time (scripts/pushtime.mjs): it times pushes of the usual shapes and goes red when a push is slow. All content is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { measure, middle, SHAPES } from '../scripts/pushtime.mjs';
import { ROOT } from '../src/selfcheck.mjs';

test('the middle time is the middle of the sorted times', () => {
  assert.equal(middle([5, 1, 3]), 3);
  assert.equal(middle([4, 1, 2, 3]), 2.5);
});

test('the shapes are a small change, a new branch, a merge of main and a large push', () => {
  assert.deepEqual(SHAPES, ['small-change', 'new-branch', 'merge-of-main', 'large-push']);
});

test('the ci workflow runs a step named push-time in the job the required check waits on', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  assert.equal(yml.split('\n').filter((l) => l.trim() === '- name: push-time').length, 1);
  assert.match(yml, /run: node scripts\/pushtime\.mjs/);
  // The gate's own list: other jobs may join it, and push-time stays in it.
  assert.match(yml, /\n  ci:\n    needs: \[[^\]]*\bpush-time\b[^\]]*\]/);
  assert.match(yml, /\n  ci:\n    needs: \[[^\]]*\bpush-time-large\b[^\]]*\]/);
  // The two jobs time every shape once between them.
  assert.deepEqual([...yml.matchAll(/--shapes (\S+)/g)].flatMap((m) => m[1].split(',')).sort(), [...SHAPES].sort());
});

test('fewer than 5 runs is refused', async () => {
  const r = await measure({ runs: 4 });
  assert.equal(r.ok, false); assert.match(r.problems[0], /at least 5/);
});

test('a clean push passes under a generous limit, and a slow push turns the step red', { timeout: 240000 }, async () => {
  const one = { runs: 3, minRuns: 3, files: 10, shapes: ['small-change'], remoteDelayMs: 0 };
  const fast = await measure({ ...one, listDelayMs: 0, limitMs: 600000 });
  assert.equal(fast.ok, true, fast.problems.join('; '));
  assert.equal(fast.rows.length, 1); assert.equal(fast.rows[0].times.length, 3);
  const limitMs = fast.rows[0].median + 1500;
  // The same push with a private list that answers 4 seconds late is over a limit set 1.5 seconds above the fast one.
  const slow = await measure({ ...one, listDelayMs: 4000, limitMs });
  assert.equal(slow.ok, false);
  assert.match(slow.problems[0], /small-change: the middle time .* is over the limit/);
});
