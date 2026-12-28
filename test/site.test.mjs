// The one-page site: it builds with one command, shows the README's real scan result, holds no private word,
// uses no italic serif, and its Pages workflow does not publish while the repository is private.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { page, resultLines, build } from '../site/build.mjs';
import { mk } from './helpers.mjs';
import { short, script, section, DATA_URL, NO_DATA } from '../site/numbers.mjs';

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
  assert.ok(html.includes(DATA_URL) && DATA_URL.endsWith('/oficiallyAkshay/footfall/footfall/products/spillproof.json'));
  assert.ok(html.includes('from people who chose to share'));
  for (const l of ['Installs', 'Repositories protected', 'Checks run']) assert.ok(html.includes(l), l);
  const keys = [...html.matchAll(/data-k="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(keys, ['found', 'fixed', 'open', 'repos', 'checks', 'installs']);
  assert.ok(html.includes('<html data-state="empty"'), 'the page opens in the no-data state');
  assert.equal([...html.matchAll(/not enough data yet</g)].length, 1);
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

// Runs the page script on stand-in elements built from the block's own markup, and gives what a reader sees.
async function filled(file) {
  const html = section();
  const el = (hidden) => ({ hidden });
  const groups = {
    legend: el(/<ul class="tl-legend[^"]*"[^>]* hidden/.test(html)),
    reach: el(/<div class="tl-reach[^"]*"[^>]* hidden/.test(html)),
  };
  const rows = {};
  const cells = [...html.matchAll(/data-k="(\w+)">([^<]*)</g)].map(([, k, words]) => {
    const group = { fixed: 'legend', open: 'legend', repos: 'reach', checks: 'reach', installs: 'reach' }[k];
    if (group) rows[k] = el(html.split(`data-row="${k}"`)[1].split('>')[0].includes(' hidden'));
    return { dataset: { k }, textContent: words, classList: { remove() {} }, closest: (q) => (q === '[data-row]' ? rows[k] : groups[group]) ?? null };
  });
  let bars = 0;
  const node = () => ({ style: { setProperty() {} }, setAttribute() {}, appendChild() {} });
  const svg = { ...node(), parentNode: { clientWidth: 1000 }, classList: { add() {} }, removeAttribute() {}, set textContent(v) { bars = 0; }, appendChild(f) { bars = f.rects(); } };
  const group = () => { const g = { ...node(), n: 0, appendChild() { g.n++; } }; return g; };
  const fragment = () => { const kids = []; return { appendChild: (g) => kids.push(g), rects: () => kids.reduce((t, g) => t + g.n, 0) }; };
  const sec = { dataset: { file: DATA_URL, max: '1000' }, querySelectorAll: () => cells, querySelector: () => null };
  const root = { dataset: { state: 'empty' } };
  const document = { documentElement: root, getElementById: (id) => (id === 'numbers' ? sec : svg), createElementNS: (ns, tag) => (tag === 'g' ? group() : node()), createDocumentFragment: fragment };
  const fetch = async () => ({ ok: !!file, json: async () => file });
  new Function('document', 'window', 'matchMedia', 'fetch', 'addEventListener', script)(document, { fetch }, () => ({ matches: true }), fetch, () => {});
  const atLoad = bars;
  await new Promise((r) => setImmediate(r));
  const seen = cells.filter((c) => (c.dataset.k === 'found' ? root.dataset.state === 'data' : !rows[c.dataset.k].hidden && !c.closest('[data-group]').hidden));
  return { words: Object.fromEntries(seen.map((c) => [c.dataset.k, c.textContent])), state: root.dataset.state, atLoad, bars, reach: !groups.reach.hidden, legend: !groups.legend.hidden };
}

// The words a reader can see with the given state: hidden elements and the other state's words are dropped.
const shown = (state) => section()
  .replace(/<(ul|div|li)\b[^>]* hidden>[^]*?<\/\1>/g, '')
  .replace(new RegExp(`<(span|p) class="(?:tl-nodata )?${state === 'empty' ? 'has' : 'none'}">(?:[^<]|<span[^<]*</span>)*</\\1>`, 'g'), '');

test('no data: faded bars, one "not enough data yet", no Reach list, the short note', async () => {
  for (const file of [null, { status: 'no data yet' }]) {
    const at = await filled(file);
    assert.deepEqual(at, { words: {}, state: 'empty', atLoad: 730, bars: 730, reach: false, legend: false });
  }
  const html = shown('empty');
  assert.equal(html.split(NO_DATA).length - 1, 1);
  assert.ok(html.includes('Totals from people who chose to share.'));
  assert.ok(!html.includes('Reach') && !html.includes('install id'));
  assert.ok(section().split(NO_DATA).length - 1 === 1, 'the block holds the words once');
});

test('part data: each number present shows, a missing one is hidden with its label, never 0', async () => {
  const some = await filled({ status: 'ok', adoption: { repos: 470 }, impact: { found: 1280, open: 90 } });
  assert.deepEqual(some.words, { found: '1.3k', open: '90', repos: '470' });
  assert.deepEqual([some.state, some.bars, some.reach, some.legend], ['data', 1000, true, true]);
  const found = await filled({ status: 'ok', impact: { found: 12 } });
  assert.deepEqual([found.words, found.reach, found.legend], [{ found: '12' }, false, false]);
  const noHeadline = await filled({ status: 'ok', installs_sending: 3, impact: { fixed: 4 } });
  assert.deepEqual(noHeadline.words, { fixed: '4', installs: '3' });
  assert.deepEqual([noHeadline.state, noHeadline.bars], ['empty', 730]);
});

test('a file in the documented shape fills each number on the page', async () => {
  const file = { version: '1.0', product: 'spillproof', status: 'ok', window_days: 30, installs_sending: 310, active_installs: 190, usage: { checks: 58640 }, adoption: { repos: 470 }, impact: { found: 1280, fixed: 1190, open: 90 } };
  const { words, state } = await filled(file);
  assert.deepEqual({ words, state }, { words: { found: '1.3k', fixed: '1.2k', open: '90', repos: '470', checks: '58.6k', installs: '310' }, state: 'data' });
});
