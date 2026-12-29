import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { testFiles, partition, checkPartition } from '../scripts/shard.mjs';

test('the parts hold every test file once, whatever the count', () => {
  const files = testFiles();
  assert.ok(files.includes('test/shard.test.mjs'));
  for (const count of [1, 2, 6, 11]) {
    const parts = partition(files, count);
    assert.deepEqual(checkPartition(files, parts), [], `count ${count}`);
  }
});

test('a file lost from a part, or held twice, is named', () => {
  const files = ['test/a.test.mjs', 'test/b.test.mjs'];
  assert.match(checkPartition(files, [['test/a.test.mjs'], []]).join('\n'), /b\.test\.mjs is in 0 parts/);
  assert.match(checkPartition(files, [['test/a.test.mjs', 'test/b.test.mjs'], ['test/a.test.mjs']]).join('\n'), /a\.test\.mjs is in 2 parts/);
});

test('the heaviest files go to different parts', () => {
  const w = { 'x': 10, 'y': 10, 'z': 1, 'q': 1 };
  const parts = partition(['x', 'y', 'z', 'q'], 2, w);
  assert.notEqual(parts.findIndex((p) => p.includes('x')), parts.findIndex((p) => p.includes('y')));
});

test('the ci workflow runs seven parts, the oldest and the newest Node version, and no other job before the one required check', () => {
  const ci = fs.readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  assert.match(ci, /part: \[1, 2, 3, 4, 5, 6, 7\]/);
  assert.match(ci, /node scripts\/shard\.mjs check 7/);
  assert.match(ci, /node-version: \["20", "26"\]/);
  assert.match(ci, /needs: \[test, versions, example, refuses, stops, contract, engine, app-alone, push-time, push-time-large\]/);
});
