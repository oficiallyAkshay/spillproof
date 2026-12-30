// Shared parts: small functions that return markup for the shared classes.
// Every value passed in must be read from the contract samples by the screen.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export const fact = (value, label, { alert = false } = {}) =>
  `<div class="sp-fact"><div class="sp-fact__value${alert ? " sp-fact__value--alert" : ""}">${esc(value)}</div><div class="sp-fact__label">${esc(label)}</div></div>`;

export const state = (kind, word) => `<span class="sp-state sp-state--${esc(kind)}">${esc(word)}</span>`;

export const nav = (label, { current = false, count = null, alert = false, href = "#" } = {}) =>
  `<a class="sp-nav" href="${esc(href)}"${current ? ' aria-current="page"' : ""}>${esc(label)}${count === null ? "" : `<span class="sp-nav__count${alert ? " sp-nav__count--alert" : ""}">${esc(count)}</span>`}</a>`;

export const next = (label, action) =>
  `<div class="sp-next"><span class="sp-next__label">${esc(label)}</span>${action}</div>`;

export const bars = (items, { width = 480, height = 120 } = {}) => {
  const max = Math.max(1, ...items.map((i) => i.value));
  const w = width / Math.max(1, items.length);
  const rects = items.map((i, n) => {
    const h = Math.round((i.value / max) * (height - 16));
    return `<rect class="sp-chart__mark${i.alert ? " sp-chart__mark--alert" : ""}" x="${n * w + 2}" y="${height - h}" width="${Math.max(2, w - 4)}" height="${h}" rx="2"><title>${esc(i.label)}: ${esc(i.value)}</title></rect>`;
  }).join("");
  return `<svg class="sp-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Bars">${rects}</svg>`;
};
