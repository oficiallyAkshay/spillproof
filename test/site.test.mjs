// The one-page site: it builds with one command, shows the README's real scan result, holds no private word,
// uses no italic serif, and its Pages workflow does not publish while the repository is private.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { page, resultLines, build } from '../site/build.mjs';
import { mk } from './helpers.mjs';
import { short, DATA_URL } from '../site/numbers.mjs';

const text = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('npm run site builds site/index.template.html into one index.html with the logo files beside it', () => {
  assert.equal(JSON.parse(text('package.json')).scripts.site, 'node site/build.mjs');
  const out = new URL(`file://${mk('site-')}/`);
  build(out);
  for (const f of ['index.html', 'logo.svg', 'logo-dark.svg', 'mark-32.png', 'mark-180.png']) assert.ok(fs.existsSync(new URL(f, out)), f);
});

test('the page shows the README scan result line for line, and the three steps', () => {
  const html = page();
  const lines = resultLines();
  assert.equal(lines.at(-1), 'FAIL (6 findings)');
  for (const l of lines) assert.ok(html.includes(l), l);
  for (const c of ['npm install --global spillproof', "export SPILLPROOF_PRIVATE_LIST_COMMAND='cat ~/.spillproof/private.txt'", 'spillproof .']) assert.ok(html.includes(`<code>${c}</code>`), c);
  assert.ok(!html.includes('{{'), 'no placeholder is left');
});

test('the page names no private word, path or host, and no hidden word block holds text', () => {
  const html = page();
  for (const w of ['quillfeather', 'vexbridge', 'harrowgate', 'tessaly', '10.42.', '/Users/', '/home/']) assert.ok(!html.toLowerCase().includes(w.toLowerCase()), w);
  assert.equal([...html.matchAll(/class="w"/g)].length, 3);
  assert.ok(!/<span class="w"[^>]*>[^<]+</.test(html), 'a word block has no text in the source');
});

test('the page has no italic and no serif face, one h1, and loads nothing but the clones badge from outside', () => {
  const html = page();
  assert.ok(!/italic|oblique|serif(?!\s*[;,]?\s*$)/i.test(html.replace(/sans-serif/g, '')), 'no italic, no serif');
  assert.equal([...html.matchAll(/<h1/g)].length, 1);
  const hosts = new Set([...html.matchAll(/(?:src|href)="(https?:\/\/[^/"]+)/g)].map((m) => m[1]));
  assert.deepEqual([...hosts].sort(), ['https://github.com', 'https://img.shields.io']);
});

test('the Pages workflow publishes only when the repository reads as public', () => {
  const wf = text('.github/workflows/pages.yml');
  assert.match(wf, /\[ "\$\{private\}" = "false" \]/);
  assert.match(wf, /build:\n\s+needs: guard\n\s+if: needs\.guard\.outputs\.public == 'true'/);
  assert.match(wf, /deploy:\n\s+needs: build/);
  for (const m of wf.matchAll(/uses: (\S+)/g)) assert.match(m[1], /@[0-9a-f]{40}$/, m[1]);
});

test('the page tells one story in four steps and a stage that changes with each', () => {
  const html = page();
  assert.deepEqual([...html.matchAll(/<article class="step[^"]*" data-state="(\d)"/g)].map((m) => m[1]), ['0', '1', '2', '3']);
  for (const k of ['state-0', 'state-1', 'state-2', 'state-3', 'PUSH REFUSED', 'IntersectionObserver']) assert.ok(html.includes(k), k);
  assert.match(html, /prefers-reduced-motion:reduce/);
});

test('the live page holds the numbers block with every number unread, and reads the footfall file', () => {
  const html = page();
  assert.ok(html.includes(DATA_URL) && DATA_URL.includes('/footfall/products/spillproof.json'));
  assert.ok(html.includes('from people who chose to share'));
  for (const l of ['Installs', 'Repositories protected', 'Checks run']) assert.ok(html.includes(l), l);
  const keys = [...html.matchAll(/data-k="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(keys, ['found', 'fixed', 'open', 'repos', 'checks', 'installs']);
  assert.ok(html.includes('<html data-state="empty"'), 'the page opens in the no-data state');
  assert.equal([...html.matchAll(/not enough data yet</g)].length >= 5, true);
  assert.ok(!/>\s*0\s*</.test(html.split('<section class="numbers"')[1].split('</section>')[0]), 'no zero');
  assert.ok(!/unique|visitors/i.test(html.replace('keeps no install id', '')), 'no unique users');
});

test('Look A: one sentence with the found count, one bar for each leak drawn by the script, no sample, no Look B', () => {
  const html = page();
  assert.match(html, /spillproof has found <span class="tl-num" data-k="found"><\/span>&nbsp;leaks\./);
  assert.ok(html.includes('id="tl-bars"'), 'the bar strip exists');
  assert.ok(!/<rect/.test(html.split('<script>')[0].split('<section class="numbers"')[1]), 'no bar is drawn before data');
  assert.ok(html.includes("createElementNS(NS,'rect')") && html.includes('Math.min(found,max)'), 'the script draws a bar for each leak, up to a cap');
  assert.ok(html.includes("class','o'"), 'open leaks are outlined');
  assert.ok(!/SAMPLE|_review|bar\.js|data-look|mock:change|look-b|tl-file|\b733\b|\b690\b|58\.6k/i.test(html), 'no sample figure, review bar or second look');
});

test('the page no longer says that it sends nothing anywhere; sharing totals is optional', () => {
  const html = page();
  assert.ok(!/sends nothing anywhere: no network, no telemetry/.test(html));
  assert.match(html, /Sharing anonymous totals is optional/);
});

test('short form: k for thousands, m for millions, b for billions, never 1000k', () => {
  const cases = [[0, '0'], [950, '950'], [1000, '1k'], [1280, '1.3k'], [58640, '58.6k'], [412000, '412k'], [999999, '1m'], [1200000, '1.2m'], [3400000000, '3.4b']];
  for (const [v, s] of cases) assert.equal(short(v), s, String(v));
});
