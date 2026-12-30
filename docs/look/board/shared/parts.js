// Shared parts: read contract samples, format numbers, build the repeated pieces.
// Every number shown is passed through from a contract field; none is made up.
export async function sample(kind, name) {
  const r = await fetch(`../../../contract/samples/${kind}/${name}.json`);
  if (!r.ok) throw new Error(`sample ${kind}/${name} missing`);
  return r.json();
}
export const n = (v) => (typeof v === "number" ? v.toLocaleString("en-US") : "");
export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
export function setTheme(mode) { document.documentElement.dataset.theme = mode; }
export function figure(num, label) {
  const f = el("div", "fig");
  f.append(el("div", "fig__num num", n(num)), el("div", "fig__label", label));
  return f;
}
export function tag(text, open) { return el("span", open ? "tag tag--open" : "tag", text); }
