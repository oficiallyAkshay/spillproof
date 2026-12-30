import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the install lines give the npm package and pin no tag', () => {
  for (const f of ['README.md', 'docs/guide.md', 'site/index.template.html']) {
    const t = read(f);
    assert.ok(t.includes('npm install --global spillproof'), f);
    assert.ok(!/npm install --global github:/.test(t), f);
    assert.ok(!/spillproof#v\d/.test(t), f);
  }
  assert.match(read('README.md'), /^1\. Install: `npm install --global spillproof`$/m);
});

test('the reference names no reviewer prompt file or frozen fixture hashes that do not exist', () => {
  const ref = read('docs/reference.md');
  assert.ok(!ref.includes('REVIEWER-PROMPT'));
  assert.ok(!ref.includes('frozen fixture hashes'));
  assert.ok(!ref.includes('Fixtures contain synthetic tokens'));
});
