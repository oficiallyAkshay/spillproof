import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mk, sh } from './helpers.mjs';
import { writeWordlist } from '../src/wordlist.mjs';
import { PLACES } from '../src/screen.mjs';

const BIN = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'bin', 'screen.mjs');
const tmp = mk('screen-');
const WORD = 'zebrafinch';
const LIST = path.join(tmp, 'list'); writeWordlist(LIST, '00112233445566778899aabbccddeeff', [WORD]);
const rand = (n) => crypto.randomBytes(n);
const PNG = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), rand(32)]);
const KEY = ['gh', 'p_', rand(18).toString('hex')].join('');
const APPROVED = path.join(tmp, 'approved'); fs.writeFileSync(APPROVED, `# approved\n${crypto.createHash('sha256').update(PNG).digest('hex')}\n`);
const run = (args, input, env = {}) => spawnSync(process.execPath, [BIN, ...args], { input, encoding: 'utf8', env: { PATH: process.env.PATH, SPILLPROOF_WORDLIST: LIST, ...env } });

// The payload of a real commit, shaped as the app-public check builds it: ref, log with binary patches, then each file whole.
function gitPayload({ file = 'notes.txt', body = 'plain\n', branch = 'main', msg = 'change', email = 'planter@example.invalid' }) {
  const work = mk('w-'); const id = { name: 'Planter', email };
  sh(work, ['init', '-q', '-b', 'main']); fs.writeFileSync(path.join(work, 'base.txt'), 'base\n'); sh(work, ['add', '-A'], id); sh(work, ['commit', '-q', '-m', 'base'], id);
  if (branch !== 'main') sh(work, ['checkout', '-q', '-b', branch]);
  fs.mkdirSync(path.dirname(path.join(work, file)), { recursive: true }); fs.writeFileSync(path.join(work, file), body);
  sh(work, ['add', '-A'], id); sh(work, ['commit', '-q', '-m', msg], id);
  const log = spawnSync('git', ['log', '-p', '--binary', '--format=fuller', '--raw', 'HEAD~1..HEAD'], { cwd: work, env: { PATH: process.env.PATH, HOME: tmp, GIT_CONFIG_GLOBAL: '/dev/null' } }).stdout;
  return Buffer.concat([Buffer.from(`ref ${branch}\n`), log, Buffer.isBuffer(body) ? body : Buffer.from(body)]);
}
const URI = 'data:image/png;base64,' + PNG.toString('base64');
const PLANTS = {
  contents: { word: () => gitPayload({ body: `${WORD}\n` }), key: () => gitPayload({ body: `${KEY}\n` }), picture: () => gitPayload({ file: 'a.png', body: rand(40).length ? Buffer.concat([PNG.subarray(0, 8), rand(32)]) : PNG }) },
  filename: { word: () => gitPayload({ file: WORD }), key: () => gitPayload({ file: KEY }), picture: () => gitPayload({ file: 'plantab.png', body: Buffer.concat([PNG.subarray(0, 8), rand(32)]) }) },
  'commit-message': { word: () => gitPayload({ msg: `change ${WORD}` }), key: () => gitPayload({ msg: `change ${KEY}` }), picture: () => gitPayload({ msg: `change ${URI}` }) },
  'branch-name': { word: () => gitPayload({ branch: `plant/${WORD}` }), key: () => gitPayload({ branch: `plant/${KEY}` }), picture: () => gitPayload({ branch: 'plant/plantab.png' }) },
  'author-email': { word: () => gitPayload({ email: `${WORD}@example.invalid` }), key: () => gitPayload({ email: `${KEY}@example.invalid` }), picture: () => gitPayload({ email: 'plantab.png@example.invalid' }) },
  'pr-text': { word: () => `pr-text\n${WORD}\n`, key: () => `pr-text\n${KEY}\n`, picture: () => `pr-text\n${URI}\n` },
  'pr-comment': { word: () => `pr-comment\n${WORD}\n`, key: () => `pr-comment\n${KEY}\n`, picture: () => `pr-comment\n${URI}\n` },
};

test('places prints all 7 places and needs no word list', () => {
  const r = run(['places'], '', { SPILLPROOF_WORDLIST: '/nonexistent' });
  assert.equal(r.status, 0);
  assert.deepEqual(r.stdout.split('\n').filter(Boolean), PLACES);
  assert.equal(PLACES.length, 7);
});

for (const place of PLACES) for (const kind of ['word', 'key', 'picture']) {
  test(`${place}: a planted ${kind} is refused`, () => {
    const r = run(['screen', place], PLANTS[place][kind]());
    assert.equal(r.status, 1, r.stderr);
    assert.ok(!r.stderr.includes(WORD) && !r.stderr.includes(KEY), 'output never repeats the match');
  });
}

for (const place of PLACES) {
  test(`${place}: clean text is allowed`, () => {
    const payload = place.startsWith('pr-') ? `${place}\nFix the footer spacing.\n` : gitPayload({ msg: 'Fix the footer spacing' });
    assert.equal(run(['screen', place], payload).status, 0);
  });
}

test('an approved picture passes, by its hash, as a file and as a data address', () => {
  const env = { SPILLPROOF_APPROVED_PICTURES: APPROVED };
  const rr = run(["screen", "contents"], gitPayload({ file: "logo.png", body: PNG }), env); assert.equal(rr.status, 0, rr.stderr);
  assert.equal(run(['screen', 'pr-text'], `pr-text\n${URI}\n`, env).status, 0);
  assert.equal(run(['screen', 'pr-text'], `pr-text\n${URI}\n`).status, 1, 'without the list it is unapproved');
});

test('fails closed: a missing or empty word list never allows', () => {
  for (const wl of ['/nonexistent/list', path.join(tmp, 'empty')]) {
    fs.writeFileSync(path.join(tmp, 'empty'), '');
    const r = run(['screen', 'pr-text'], 'pr-text\nhello\n', { SPILLPROOF_WORDLIST: wl });
    assert.notEqual(r.status, 0);
    assert.equal(r.status, 2);
  }
});

test('usage faults exit 2', () => {
  assert.equal(run(['screen', 'nowhere'], '').status, 2);
  assert.equal(run([], '').status, 2);
});
