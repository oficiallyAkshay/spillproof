import { sources } from "./model.mjs";
import { REASON, w, day, hour } from "./words.mjs";

export function el(tag, cls, ...kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  const add = (k) => { if (k == null || k === false) return; if (Array.isArray(k)) k.forEach(add); else e.append(k.nodeType ? k : document.createTextNode(String(k))); };
  kids.forEach(add);
  return e;
}
export const attr = (e, o) => { for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); return e; };

const P = {
  leak: "M12 3 2.5 20h19L12 3zm0 6v5m0 3v.01",
  check: "M5 12.5l4.5 4.5L19 7.5",
  unknown: "M9.5 9a2.5 2.5 0 115 0c0 1.7-2.5 2-2.5 4m0 3v.01",
  run: "M7 5l12 7-12 7z",
  stop: "M7 7h10v10H7z",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  repos: "M4 5h16v5H4zM4 14h16v5H4z",
  rules: "M6 4h12v16H6zM9 9h6M9 13h6",
  clock: "M12 4a8 8 0 100 16 8 8 0 000-16zm0 4v4l3 2",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
};
export function icon(name, size = 16) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", size); s.setAttribute("height", size);
  s.setAttribute("aria-hidden", "true"); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", P[name] || P.unknown); s.appendChild(p);
  return s;
}

/* a Fact as a node: its value, or a hatched mark with the reason in words. Never 0 for unknown. */
export function n(f, cls = "") {
  if (f.value == null) {
    const u = el("span", "unk " + cls, el("span", "sr", w(REASON, f.reason)));
    attr(u, { role: "img", "aria-label": w(REASON, f.reason), title: w(REASON, f.reason) }); return u;
  }
  return el("span", "num " + cls, typeof f.value === "number" ? f.value.toLocaleString("en-US") : String(f.value));
}
export const reasonText = (f) => w(REASON, f.reason);

/* where the contract samples are: the repository layout, or the capture layout */
async function getJson(kind, file) {
  const bases = [new URL("../../../../contract/samples/", import.meta.url), new URL("../../contract/samples/", import.meta.url)];
  for (const b of bases) {
    try { const x = new XMLHttpRequest(); x.open("GET", new URL(kind + "/" + file + ".json", b), false); x.send(); if (x.status === 200) return JSON.parse(x.responseText); } catch (e) { /* next */ }
  }
  return null;
}
export async function load(screen, state) {
  const src = sources(screen, state);
  const out = { src };
  for (const k of ["status", "runs", "repositories", "rules", "report", "action"]) {
    if (src[k]) out[k] = await getJson(src[k][0], src[k][1]);
  }
  return out;
}
export function params() { const p = new URLSearchParams(location.search); return { screen: p.get("screen"), state: p.get("state") }; }
export function appearance(a) { if (a) document.documentElement.dataset.appearance = a; }
export function failed(root) { root.append(el("div", "banner", "The answer of the engine could not be read.")); }
export { day, hour };
