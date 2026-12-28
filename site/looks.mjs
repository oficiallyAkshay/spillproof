// Two variations of the Ledger look of the numbers block, drawn with clearly marked SAMPLE numbers, for the owner to pick from.
// They are written to site/dist only for the preview (npm run preview); the published site build leaves them out.
const SAMPLE = {
  installs: 1280,
  repos: 412,
  checks: 58640,
  found: 733,
  fixed: 690,
  open: 43,
};

// Short form of a count: 950 stays 950, 1,280 is 1.3k, 58,640 is 58.6k, 1,200,000 is 1.2m, 3,400,000,000 is 3.4b.
export function short(v) {
  const units = [[1e9, 'b'], [1e6, 'm'], [1e3, 'k']];
  for (let i = 0; i < units.length; i++) {
    const [size, suffix] = units[i];
    if (v < size) continue;
    const q = v / size;
    const r = Number(q.toFixed(q < 100 ? 1 : 0));
    if (r >= 1000 && i > 0) return short(r * size); // 999,999 rounds up to 1m, never 1000k
    return `${r}${suffix}`;
  }
  return String(v);
}
const full = (v) => v.toLocaleString('en-US');
const NOTE = 'Totals only, from people who chose to share. No one is counted twice, because spillproof keeps no install id.';
const pct = (a, b) => Math.round((a / b) * 100);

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
.mono{font-family:ui-monospace,Menlo,monospace}
.grp{font:700 .8rem/1 ui-monospace,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--soft)}
.note{color:var(--soft);font-size:.92rem;max-width:40rem;margin:1.5rem 0 0}
${css}
</style></head><body>
<div class="sample">SAMPLE NUMBERS. ${title}. These are not real counts.</div>
<div class="wrap"><h1>What spillproof has done so far</h1>`;
const tail = `<p class="note">${NOTE}</p></div></body></html>`;
const num = (v, cls = '') => `<span class="v mono ${cls}" title="${full(v)}">${short(v)}</span>`;

// Ledger 1, stacked groups: two groups on one ruled table. In each group one lead row is large and its detail rows sit under it, indented and smaller.
const stacked = () => head('Ledger 1: stacked groups', `
.led{max-width:40rem;margin-top:1.5rem}
.led .grp{display:block;margin:2.2rem 0 .3rem;padding-bottom:.5rem;border-bottom:2px solid var(--ink)}
.row{display:flex;align-items:baseline;justify-content:space-between;border-bottom:1px solid var(--rule)}
.lead{padding:.9rem 0}.lead .l{font-weight:700}.lead .v{font-size:2.6rem;font-weight:800;line-height:1.1}
.sub{padding:.5rem 0 .5rem 1.4rem;color:var(--soft)}.sub .v{font-size:1.25rem;font-weight:700;color:var(--ink)}
.open .v,.open .l{color:var(--blue)}
.share{height:.5rem;background:var(--rule);border-radius:3px;overflow:hidden;margin:.7rem 0 .2rem}
.share i{display:block;height:100%;background:var(--bar)}
.cap{font-size:.85rem;color:var(--soft);margin:0 0 .4rem}
`) + `<div class="led">
<span class="grp">Reach</span>
<div class="row lead"><span class="l">Repositories protected</span>${num(SAMPLE.repos)}</div>
<div class="row sub"><span class="l">Installs</span>${num(SAMPLE.installs)}</div>
<div class="row sub"><span class="l">Checks run</span>${num(SAMPLE.checks)}</div>
<span class="grp">Leaks</span>
<div class="row lead"><span class="l">Leaks found</span>${num(SAMPLE.found)}</div>
<div class="share" role="img" aria-label="${pct(SAMPLE.fixed, SAMPLE.found)} percent fixed"><i style="width:${pct(SAMPLE.fixed, SAMPLE.found)}%"></i></div>
<p class="cap">${pct(SAMPLE.fixed, SAMPLE.found)}% fixed</p>
<div class="row sub"><span class="l">Leaks fixed</span>${num(SAMPLE.fixed)}</div>
<div class="row sub open"><span class="l">Leaks still open</span>${num(SAMPLE.open)}</div>
</div>` + tail;

// Ledger 2, two panels: two ruled panels side by side, each opens with one big headline number and keeps its detail rows below it.
const panels = () => head('Ledger 2: two panels', `
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(17rem,1fr));gap:2rem;margin-top:1.5rem;max-width:52rem}
.pan{border-top:4px solid var(--ink);padding-top:.8rem}
.pan.lk{border-top-color:var(--blue)}
.big{display:block;font-size:4.2rem;font-weight:800;line-height:1.05;letter-spacing:-.03em;margin:.6rem 0 .1rem}
.bl{color:var(--soft);margin:0 0 1rem}
.row{display:flex;justify-content:space-between;align-items:baseline;padding:.55rem 0;border-top:1px solid var(--rule)}
.row .v{font-size:1.3rem;font-weight:700}
.open .v,.open .l{color:var(--blue)}
`) + `<div class="cols">
<section class="pan"><span class="grp">Reach</span>${num(SAMPLE.repos, 'big')}<p class="bl">Repositories protected</p>
<div class="row"><span class="l">Installs</span>${num(SAMPLE.installs)}</div>
<div class="row"><span class="l">Checks run</span>${num(SAMPLE.checks)}</div></section>
<section class="pan lk"><span class="grp">Leaks</span>${num(SAMPLE.found, 'big')}<p class="bl">Leaks found</p>
<div class="row"><span class="l">Leaks fixed</span>${num(SAMPLE.fixed)}</div>
<div class="row open"><span class="l">Leaks still open</span>${num(SAMPLE.open)}</div></section>
</div>` + tail;

export function looks() {
  return { 'numbers-ledger-1.html': stacked(), 'numbers-ledger-2.html': panels() };
}
