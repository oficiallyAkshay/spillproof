import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { testFiles, partition, checkPartition, OWN_JOBS } from '../scripts/shard.mjs';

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
  assert.match(ci, /needs: \[test, versions, example, refuses, stops, contract, engine, metrics, app-alone, app-meets-engine, push-time, push-time-large\]/);
});

test('the shards skip the three suites that run as their own jobs, and the ci jobs run them', () => {
  const files = testFiles();
  assert.deepEqual(OWN_JOBS, ['test/pushtime.test.mjs', 'test/refuses.test.mjs', 'test/stops.test.mjs']);
  const listed = partition(files, 7).flat();
  for (const f of OWN_JOBS) {
    assert.ok(fs.existsSync(new URL(`../${f}`, import.meta.url)), `${f} exists`);
    assert.ok(!files.includes(f) && !listed.includes(f), `${f} is in no part`);
  }
  assert.ok(files.includes('test/shard.test.mjs'));
  const ci = fs.readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  for (const j of ['stops', 'refuses', 'pushtime']) assert.match(ci, new RegExp(`node scripts/${j}\\.mjs`), `a job runs scripts/${j}.mjs`);
});

test('codeql has a concurrency group that cancels only on a pull request', () => {
  const wf = fs.readFileSync(new URL('../.github/workflows/codeql.yml', import.meta.url), 'utf8');
  assert.match(wf, /^concurrency:\n\s+group: codeql-\$\{\{ github\.event_name == 'pull_request' && github\.ref \|\| github\.sha \}\}\n\s+cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/m);
});

test('no pages workflow is left, and a failed traffic count opens an issue', () => {
  assert.ok(!fs.existsSync(new URL('../.github/workflows/pages.yml', import.meta.url)));
  const wf = fs.readFileSync(new URL('../.github/workflows/clonometer.yml', import.meta.url), 'utf8');
  assert.match(wf, /alert:\n\s+needs: count\n\s+if: always\(\) && needs\.count\.result == 'failure'/);
  assert.match(wf, /issues: write/);
  assert.match(wf, /gh issue (create|comment)/);
});
