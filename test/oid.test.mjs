// The one object id pattern: 40 hex and 64 hex both pass, every tool reads ids through it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OID } from '../src/oid.mjs';
import { repoSettingsFault } from '../src/reposettings.mjs';
import { ZERO } from './git.mjs';

test('the pattern takes 40 and 64 hex and nothing between or beyond', () => {
  for (const n of [40, 64]) assert.ok(OID.test('a1'.repeat(n / 2)), `${n}`);
  for (const n of [0, 39, 41, 63, 65]) assert.ok(!OID.test('a'.repeat(n)), `${n}`);
  assert.ok(!OID.test('A'.repeat(40)));
  assert.ok(OID.test(ZERO));
});

test('a settings entry takes a 64-hex commit id, as the push and the command do', () => {
  assert.equal(repoSettingsFault({ commitAllow: [{ sha: 'b'.repeat(64), reason: 'a named public commit' }] }), null);
});

test('the id pattern is written once in the source', () => {
  let n = 0;
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (/\.mjs$/.test(e.name)) n += fs.readFileSync(p, 'utf8').split('[0-9a-f]{40}').length - 1; } };
  for (const d of ['src', 'bin', 'scripts']) walk(new URL(`../${d}`, import.meta.url).pathname);
  assert.equal(n, 1);
});
