import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the install lines name the GitHub release, not a package npm does not hold', () => {
  for (const f of ['README.md', 'docs/guide.md']) assert.ok(!read(f).includes('npm install --global spillproof'), f);
  assert.match(read('docs/guide.md'), /npm install --global github:oficiallyAkshay\/spillproof#v\d+\.\d+\.\d+/);
  assert.match(read('README.md'), /GitHub release/);
});

test('the reference names no reviewer prompt file or frozen fixture hashes that do not exist', () => {
  const ref = read('docs/reference.md');
  assert.ok(!ref.includes('REVIEWER-PROMPT'));
  assert.ok(!ref.includes('frozen fixture hashes'));
  assert.ok(!ref.includes('Fixtures contain synthetic tokens'));
});
