// Three looks of the numbers block, drawn with clearly marked SAMPLE numbers, for the owner to pick from.
// They are written to site/dist only for the preview (npm run preview); the published site build leaves them out.
const SAMPLE = [
  ['installs', 'Installs', 1280],
  ['repos', 'Repositories protected', 412],
  ['checks', 'Checks run', 58640],
  ['found', 'Leaks found', 733],
  ['fixed', 'Leaks fixed', 690],
  ['open', 'Leaks still open', 43],
];
const n = (v) => v.toLocaleString('en-US');
const NOTE = 'Totals only, from people who chose to share. No one is counted twice, because spillproof keeps no install id.';

const head = (title, css) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark">
<title>${title}</title>
<style>
:root{--paper:#fff;--ink:#0b0b0c;--soft:#55575c;--rule:#d9dadd;--blue:#1448c7;--wash:#f5f6f8;--bar:#0b0b0c}
@media (prefers-color-scheme:dark){:root{--paper:#0c0d0f;--ink:#f1f2f4;--soft:#a0a3aa;--rule:#2b2d33;--blue:#7ea4ff;--wash:#15171a;--bar:#f1f2f4}}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:400 18px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.wrap{max-width:68rem;margin:0 auto;padding:0 1.25rem 3rem}
.sample{background:var(--blue);color:var(--paper);font:700 .85rem/1.4 ui-monospace,Menlo,monospace;padding:.5rem 1.25rem;text-align:center}
h1{font-size:clamp(1.8rem,5vw,3rem);line-height:1.1;margin:2.5rem 0 .5rem;letter-spacing:-.02em}
h2{font-size:1.2rem;margin:0 0 .4rem}
.note{color:var(--soft);font-size:.92rem;max-width:40rem;margin:1.2rem 0 0}
${css}
</style></head><body>
<div class="sample">SAMPLE NUMBERS. Look ${title[0]}. These are not real counts.</div>
<div class="wrap"><h1>What spillproof has done so far</h1>`;
const tail = `<p class="note">${NOTE}</p></div></body></html>`;

// A: Ledger. Six rows of a plain table, label on the left, number on the right in mono type.
const ledger = () => head('A Ledger', `
table{width:100%;max-width:40rem;border-collapse:collapse;margin-top:1.5rem}
th,td{padding:.7rem 0;border-bottom:1px solid var(--rule);text-align:left;font-weight:400}
td{text-align:right;font:700 1.5rem/1.2 ui-monospace,Menlo,monospace}
tr.open td{color:var(--blue)}
`) + `<table>${SAMPLE.map(([k, l, v]) => `<tr class="${k}"><th scope="row">${l}</th><td>${n(v)}</td></tr>`).join('')}</table>` + tail;

// B: Meter. Three headline tiles, then one bar that splits the leaks found into fixed and still open.
const meter = () => head('B Meter', `
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));gap:1rem;margin:1.5rem 0 2.5rem}
.tile{background:var(--wash);border:1px solid var(--rule);border-radius:8px;padding:1.1rem}
.tile b{display:block;font:760 2.4rem/1.1 ui-sans-serif,system-ui,sans-serif;letter-spacing:-.02em}
.tile span{color:var(--soft);font-size:.9rem}
.split{display:flex;height:2.6rem;border-radius:6px;overflow:hidden;border:1px solid var(--rule);max-width:44rem}
.split i{display:block;height:100%}
.split .f{background:var(--bar)}
.split .o{background:var(--blue)}
.key{display:flex;gap:1.5rem;flex-wrap:wrap;margin-top:.7rem;font-size:.95rem}
.key b{font-family:ui-monospace,Menlo,monospace}
`) + `<div class="tiles">${SAMPLE.slice(0, 3).map(([, l, v]) => `<div class="tile"><b>${n(v)}</b><span>${l}</span></div>`).join('')}</div>
<h2>Leaks found, ${n(SAMPLE[3][2])}</h2>
<div class="split" role="img" aria-label="${n(SAMPLE[4][2])} fixed, ${n(SAMPLE[5][2])} still open"><i class="f" style="width:${(SAMPLE[4][2] / SAMPLE[3][2]) * 100}%"></i><i class="o" style="width:${(SAMPLE[5][2] / SAMPLE[3][2]) * 100}%"></i></div>
<div class="key"><span>Leaks fixed <b>${n(SAMPLE[4][2])}</b></span><span style="color:var(--blue)">Leaks still open <b>${n(SAMPLE[5][2])}</b></span></div>` + tail;

// C: Tape. A receipt: a narrow strip of mono lines with dotted leaders, in the redacted spirit of the page.
const row = ([, l, v]) => `<div class="r"><span>${l}</span><span></span><b>${n(v)}</b></div>`;
const tape = () => head('C Tape', `
.tape{max-width:26rem;margin:1.5rem 0 0;border:2px solid var(--ink);border-radius:4px;padding:1.2rem 1.3rem;background:var(--wash);font:400 1rem/2 ui-monospace,Menlo,monospace;transform:rotate(-.6deg)}
.tape .r{display:flex;gap:.5rem}
.tape .r span:nth-child(2){flex:1;border-bottom:2px dotted var(--soft);margin-bottom:.55em}
.tape .r b{font-weight:700}
.tape hr{border:0;border-top:2px solid var(--ink);margin:.5rem 0}
`) + `<div class="tape">${SAMPLE.slice(0, 3).map(row).join('')}<hr>${SAMPLE.slice(3).map(row).join('')}</div>` + tail;

export function looks() {
  return { 'numbers-a.html': ledger(), 'numbers-b.html': meter(), 'numbers-c.html': tape() };
}
