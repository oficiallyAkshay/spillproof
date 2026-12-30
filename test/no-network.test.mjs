// The checks send nothing anywhere: no module spillproof runs imports a network module or calls fetch. The one exception is
// src/metrics.mjs, the anonymous numbers, which are off until the person says yes (test/metrics-off.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../src/selfcheck.mjs';

const NETWORK = /\bfrom\s+['"](node:)?(http|https|http2|net|tls|dgram|dns)['"]|\brequire\(\s*['"](node:)?(http|https|http2|net|tls|dgram|dns)['"]|\bfetch\s*\(|\bWebSocket\b/;

test('no file under bin/, src/ or hooks/ opens a network connection, but the anonymous numbers', () => {
  const files = ['bin', 'src', 'hooks'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).map((f) => path.join(d, f)));
  assert.ok(files.length > 10, 'the scan reads the modules');
  const own = path.join('src', 'metrics.mjs');
  assert.ok(files.includes(own));
  for (const f of files) if (f !== own) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, f), 'utf8'), NETWORK, f);
});
