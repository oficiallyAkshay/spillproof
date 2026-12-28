// The own scan of each release tag, and the version check of its record.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scanNewest, recordClean } from '../scripts/own-scan.mjs';

const SHA = 'd'.repeat(40);
const gh = (args) => (args[1].includes('releases/latest') ? 'v9.9.9\n' : `${SHA}\n`);

test('a new tag with no record starts one own-scan audit and records it with the tag', () => {
  const audits = []; const recs = [];
  const r = scanNewest('own/r', { read: () => ({ version: 'v9.9.8', finds: 0, unread: 0 }), audit: (sha) => { audits.push(sha); return { finds: 0, unread: 0 }; }, record: (x) => recs.push(x), run: gh });
  assert.equal(r, 'scanned');
  assert.deepEqual(audits, [SHA]);
  assert.deepEqual(recs, [{ version: 'v9.9.9', finds: 0, unread: 0 }]);
});
test('no record at all also starts one audit', () => {
  let n = 0;
  scanNewest('own/r', { read: () => null, audit: () => { n++; return { finds: 1, unread: 2 }; }, record: () => {}, run: gh });
  assert.equal(n, 1);
});
test('a tag that already has a record starts none', () => {
  let n = 0;
  const r = scanNewest('own/r', { read: () => ({ version: 'v9.9.9', finds: 0, unread: 0 }), audit: () => { n++; return {}; }, record: () => { n++; }, run: gh });
  assert.equal(r, 'present');
  assert.equal(n, 0);
});
test('a record with an older version than the newest tag is not clean', () => {
  assert.equal(recordClean({ version: 'v0.3.4', finds: 0, unread: 0 }, 'v0.3.5'), false);
  assert.equal(recordClean({ finds: 0, unread: 0 }, 'v0.3.5'), false);
  assert.equal(recordClean(null, 'v0.3.5'), false);
  assert.equal(recordClean({ version: 'v0.3.5', finds: 1, unread: 0 }, 'v0.3.5'), false);
  assert.equal(recordClean({ version: 'v0.3.5', finds: 0, unread: 0 }, 'v0.3.5'), true);
});
