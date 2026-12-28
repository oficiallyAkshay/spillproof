// Builds the one-page site into site/dist from site/index.template.html, the logo files of assets/ and the real scan
// result block of the README's "In action" section (the block test/stranger.test.mjs holds equal to a real scan).
// Run: node site/build.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { section, script, SAMPLE } from './numbers.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const COPY = ['logo.svg', 'logo-dark.svg', 'mark-32.png', 'mark-180.png'];

export function resultLines() {
  const m = /^## In action\n[^]*?```text\n([^]*?)```/m.exec(read('README.md'));
  if (!m) throw new Error('README.md has no In action result block');
  return m[1].trim().split('\n');
}

export function page({ sample = false } = {}) {
  const result = resultLines().map((l) => (l.startsWith('FAIL') ? `<span class="v">${esc(l)}</span>` : esc(l))).join('\n');
  const tail = sample ? '' : `<script>${script}</script>`;
  return read('site/index.template.html').replace('{{RESULT}}', () => result).replace('{{NUMBERS}}', () => section(sample ? SAMPLE : null)).replace('{{NUMBERS_SCRIPT}}', () => tail);
}

export function build(out = new URL('site/dist/', root), { sample = false } = {}) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(new URL('index.html', out), page({ sample }));
  for (const f of COPY) fs.copyFileSync(new URL(`assets/${f}`, root), new URL(f, out));
  return fileURLToPath(out);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`site built: ${build()}`);
