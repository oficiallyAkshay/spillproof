// scripts/file-times.mjs names the test file that was started, not the shared file that defines its tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import fileTimes from '../scripts/file-times.mjs';

async function* events(list) { yield* list; }
async function report(list) { let out = ''; for await (const line of fileTimes(events(list))) out += line; return out; }

test('grouped tests are timed under the file that was started, and the shared file gets no line', async () => {
  const shared = '/repo/test/matrix-group.mjs';
  const out = await report([
    { type: 'test:pass', data: { nesting: 0, file: shared, details: { duration_ms: 4000 } } },
    { type: 'test:summary', data: { file: '/repo/test/planted-matrix-1.test.mjs', duration_ms: 4500 } },
    { type: 'test:pass', data: { nesting: 0, file: shared, details: { duration_ms: 2000 } } },
    { type: 'test:summary', data: { file: '/repo/test/planted-matrix-2.test.mjs', duration_ms: 2500 } },
    { type: 'test:summary', data: { file: undefined, duration_ms: 7000 } },
  ]);
  assert.match(out, /"test\/planted-matrix-1\.test\.mjs": 4\.5,/);
  assert.match(out, /"test\/planted-matrix-2\.test\.mjs": 2\.5,/);
  assert.doesNotMatch(out, /matrix-group/);
});
