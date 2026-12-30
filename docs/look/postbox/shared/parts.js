// Shared parts. Every number passed in must come from a contract sample field; a part
// given null leaves the number out and shows the reason, never a made-up value.
export const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const num = (v) => (v === null || v === undefined) ? '' : String(v);

export function sidebar(current, counts = {}) {
  const items = [['home','Home'],['repositories','Repositories'],['rules','Rules']];
  return `<nav class="sidebar" aria-label="Spillproof"><div class="side-group">Spillproof</div>` +
    items.map(([id, name]) => `<a class="side-item" href="${id}.html"${id===current?' aria-current="page"':''}>${name}` +
      (counts[id]!==undefined?`<span class="count num${id==='home'&&counts[id]>0?' alert':''}">${num(counts[id])}</span>`:'') + `</a>`).join('') + `</nav>`;
}
export function toolbar(title, sub, checkState = 'idle') {
  const busy = checkState === 'running';
  return `<header class="toolbar"><span class="title">${esc(title)}</span><span class="sub">${esc(sub||'')}</span>` +
    `<button class="btn primary"${busy?' aria-busy="true" disabled':''}>${busy?'Checking…':'Check all now'}</button></header>`;
}
export function kpi(label, value, field, cls = '') {
  if (value === null || value === undefined) return `<div class="card kpi ${cls}"><div class="label">${esc(label)}</div><div class="figure muted">–</div><div class="src">No contract field</div></div>`;
  return `<div class="card kpi ${cls}"><div class="label">${esc(label)}</div><div class="figure num">${num(value)}</div><div class="src">${esc(field)}</div></div>`;
}
export function chip(kind, text) { return `<span class="chip ${kind}">${esc(text)}</span>`; }
export function meter(done, total) { const p = total ? Math.round(100*done/total) : 0; return `<div class="meter" role="progressbar" aria-valuenow="${done}" aria-valuemax="${total}"><span style="width:${p}%"></span></div>`; }
export function empty(title, text) { return `<div class="card empty"><h2>${esc(title)}</h2><p>${esc(text)}</p></div>`; }
// Column chart from runs[] (oldest left): height = finds.total; a run with an unknown total
// (running, unread) is an outline column of fixed height, never a made-up count.
export function runsChart(runs, w = 560, h = 120) {
  const list = [...runs].reverse();
  const max = Math.max(1, ...list.map(r => r.finds && r.finds.total || 0));
  const bw = Math.max(6, Math.floor((w-40)/Math.max(list.length,1))-4);
  const bars = list.map((r,i) => { const t = r.finds ? r.finds.total : null, x = 36+i*(bw+4);
    if (t === null || t === undefined) return `<rect class="mark unknown" x="${x}" y="${h-16-10}" width="${bw}" height="10" rx="2" fill="none" stroke="currentColor"><title>${esc(r.started_at)}: ${esc(r.outcome)}</title></rect>`;
    const bh = Math.max(4, Math.round((h-24)*t/max));
    return `<rect class="mark ${t?'found':'none'}" x="${x}" y="${h-16-bh}" width="${bw}" height="${bh}" rx="2"><title>${esc(r.started_at)}: ${t}</title></rect>`; }).join('');
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Leaks found per check"><line class="grid" x1="32" x2="${w}" y1="${h-16}" y2="${h-16}"/>${bars}</svg>`;
}
