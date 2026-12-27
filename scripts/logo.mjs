// Draws the logo files in assets/ from their one source, assets/logo.json: the mark (a capped cup, tipped,
// its liquid still level), the outlined wordmark, and the two lockups (on light and on dark backgrounds).
// The PNG sizes of the mark are made from assets/mark.svg by a browser; test/logo.test.mjs checks their sizes.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const asset = (name) => new URL(`../assets/${name}`, import.meta.url);
export const source = () => JSON.parse(fs.readFileSync(asset('logo.json'), 'utf8'));

const paint = (s, { ink, paper }) => s.replaceAll('{ink}', ink).replaceAll('{paper}', paper);
const words = (spec) => spec.wordmark.glyphs.map((g) => g.d).join(' ');

// Every file this script writes, by name.
export function draw(spec) {
  const { label, colors } = spec;
  const [, , w, h] = spec.wordmark.viewBox.split(' ').map(Number);
  const mark = paint(spec.mark, colors);
  const lockup = (fill) => {
    // The mark is as tall as the wordmark's box; the words start one third of a mark to its right.
    const size = h, gap = Math.round(size / 3);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + gap + w} ${size}" role="img" aria-label="${label}"><svg width="${size}" height="${size}" viewBox="0 0 24 24">${mark}</svg><svg x="${size + gap}" width="${w}" height="${h}" viewBox="${spec.wordmark.viewBox}"><path fill="${fill}" d="${words(spec)}"/></svg></svg>\n`;
  };
  return {
    'mark.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" role="img" aria-label="${label}">${mark}</svg>\n`,
    'wordmark.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${spec.wordmark.viewBox}" role="img" aria-label="${label}"><path fill="${colors.ink}" d="${words(spec)}"/></svg>\n`,
    'logo.svg': lockup(colors.ink),
    'logo-dark.svg': lockup(colors.paper),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  for (const [name, text] of Object.entries(draw(source()))) fs.writeFileSync(asset(name), text);
}
