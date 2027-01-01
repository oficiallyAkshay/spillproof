// The old changelog lives in Shipsheet as old notes (.shipsheet/feed.json): one note for each version, with the technical detail of that
// version as its developer text. Each entry of the old file is held under the version that brought it. The change "A release that holds a
// feature raises the middle number" was in no release yet when the file moved, so it has no note here.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { ROOT } from '../src/selfcheck.mjs';

const feed = JSON.parse(fs.readFileSync(`${ROOT}/.shipsheet/feed.json`, 'utf8'));
// [version, entries of the old file it held, start of the sha-256 of their text]
const OLD = [
  ['0.3.20', 1, '3e8e99aa14ebe65d'],
  ['0.3.17', 1, '178f3edc8102ba86'],
  ['0.3.16', 1, 'af8a4cc90eac8a96'],
  ['0.3.15', 1, '30607540ecc6bb4e'],
  ['0.3.7', 1, 'b1161a1f6e6b6b9d'],
  ['0.3.6', 2, '0df7de31beda6148'],
  ['0.3.5', 2, '15e3747931613467'],
  ['0.3.4', 4, '776fd94a6096a9e2'],
  ['0.3.3', 8, 'eefc4bab54ed8e7c'],
  ['0.3.1', 9, 'f9dfeb57641f5335'],
  ['0.3.0', 19, '9002ed5366d2c7aa'],
  ['0.2.0', 13, 'e6b7250c3bc01402'],
];

test('the feed holds one note for each version of the old changelog, newest first', () => {
  assert.deepEqual(feed.entries.map((e) => e.version), OLD.map((o) => o[0]));
  const key = (v) => v.split('.').map(Number);
  for (let i = 1; i < feed.entries.length; i++) {
    const [a, b] = [key(feed.entries[i - 1].version), key(feed.entries[i].version)];
    assert.ok(a[1] > b[1] || (a[1] === b[1] && a[2] > b[2]), 'newest first');
  }
});

for (const [version, count, hash] of OLD) {
  test(`every entry of the old file for ${version} is in the feed under ${version}`, () => {
    const e = feed.entries.find((x) => x.version === version);
    const lines = e.developer.split('\n\n');
    assert.equal(lines.length, count);
    for (const l of lines) assert.ok(l.startsWith('- ') && l.length > 40, l.slice(0, 30));
    assert.equal(crypto.createHash('sha256').update(e.developer).digest('hex').slice(0, 16), hash);
  });
}

test('each note reads plainly: a title of 2 to 6 words, one sentence of at most 25 words, a date and no repeat', () => {
  const titles = new Set(), sentences = new Set();
  for (const e of feed.entries) {
    const t = e.title.split(/\s+/).length;
    assert.ok(t >= 2 && t <= 6, e.title);
    assert.ok(e.sentence.split(/\s+/).length <= 25, e.sentence);
    assert.ok(e.sentence.endsWith('.') && !e.sentence.includes('. '), e.sentence);
    assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/);
    titles.add(e.title.toLowerCase()); sentences.add(e.sentence);
  }
  assert.equal(titles.size, feed.entries.length);
  assert.equal(sentences.size, feed.entries.length);
});

test('the changelog file is one line that links to the release notes', () => {
  const lines = fs.readFileSync(`${ROOT}/CHANGELOG.md`, 'utf8').split('\n').filter(Boolean);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /\]\(https:\/\/github\.com\/oficiallyAkshay\/spillproof\/releases\)/);
});
