// The logo files in assets/ are what their one source draws, and the mark's PNGs are the listed sizes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { draw, source } from '../scripts/logo.mjs';

const asset = (name) => new URL(`../assets/${name}`, import.meta.url);

test('every committed logo SVG is what assets/logo.json draws, one outline per letter of the name', () => {
  const spec = source();
  assert.equal(spec.wordmark.glyphs.map((g) => g.letter).join(''), spec.label);
  for (const [name, text] of Object.entries(draw(spec))) assert.equal(fs.readFileSync(asset(name), 'utf8'), text, name);
});

test('the mark ships as a square PNG at each listed size', () => {
  for (const size of source().png) {
    const png = fs.readFileSync(asset(`mark-${size}.png`));
    assert.equal(png.toString('latin1', 12, 16), 'IHDR', `mark-${size}.png is a PNG`);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size], `mark-${size}.png is ${size} by ${size}`);
  }
});
