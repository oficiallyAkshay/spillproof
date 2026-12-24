// Only src/metrics-send.mjs opens a network connection, only to the one analytics host, and only metrics.mjs starts it (as a separate
// process, never an import). Every other module imports no network module and calls no fetch.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../src/selfcheck.mjs';
import { ENDPOINT } from '../src/metrics.mjs';

const SENDER = path.join('src', 'metrics-send.mjs');

const NETWORK = /\bfrom\s+['"](node:)?(http|https|http2|net|tls|dgram|dns)['"]|\brequire\(\s*['"](node:)?(http|https|http2|net|tls|dgram|dns)['"]|\bfetch\s*\(|\bWebSocket\b/;

test('no file under bin/, src/ or hooks/ opens a network connection', () => {
  const files = ['bin', 'src', 'hooks'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).map((f) => path.join(d, f)));
  assert.ok(files.length > 10, 'the scan reads the modules');
  for (const f of files.filter((x) => x !== SENDER)) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, f), 'utf8'), NETWORK, f);
});

test('the one sender posts to the one analytics host and nothing else imports it', () => {
  const text = fs.readFileSync(path.join(ROOT, SENDER), 'utf8');
  assert.deepEqual([...new Set(text.match(/https?:\/\/[^'"\s)]+/g))], [ENDPOINT]);
  const files = ['bin', 'src', 'hooks'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).map((f) => path.join(d, f)));
  const users = files.filter((f) => f !== SENDER && /metrics-send/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  assert.deepEqual(users, [path.join('src', 'metrics.mjs')]);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'src', 'metrics.mjs'), 'utf8'), /^import .*metrics-send/m);
});
