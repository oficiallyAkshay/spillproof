/* Small parts every direction composes in its own way. No contract number is made here. */
import { el, n, icon, attr, reasonText, day, hour } from "./dom.mjs";
import { w, KIND, STEP, STATE, OUTCOME, SCOPE, REASON, ago, dur } from "./words.mjs";

export const toneOf = (state) => (state === "leak_open" ? "leak" : state === "clear" ? "clear" : state === "running" ? "running" : "unknown");
export function mark(tone, label) {
  const m = el("span", "mark mark--" + tone, icon(tone === "leak" ? "leak" : tone === "clear" ? "check" : tone === "running" ? "run" : "unknown"));
  return attr(m, { role: "img", "aria-label": label });
}
export function verdictText(v) {
  if (v.tone === "leak") return [n(v.count, "big"), " ", v.count.value === 1 ? "secret leaks now" : "secrets leak now"];
  return [v.words];
}
export const verdictSub = (v) => v.tone === "leak" ? "Fix the first one below." : v.tone === "clear" ? "Clear at the last check." : v.tone === "running" ? "A full check is running." : v.reason ? w(REASON, v.reason) + "." : "Run a check to see where things stand.";
export const kindChips = (list) => list.map((k) => el("span", "chip", w(KIND, k.kind) + " ", n(k.count)));
export const stepLabel = (s) => w(STEP, s);
export const stamp = (iso) => day(iso) + ", " + hour(iso) + " UTC";
export function whenFact(f, lastReason) { return f.value ? stamp(f.value) : el("span", "chip", w(REASON, lastReason || f.reason)); }
export function link(text, screen, state, cls = "btn") {
  const a = el("a", cls, text); a.href = "?screen=" + screen + (state ? "&state=" + state : ""); return a;
}

/* bars: one bar per run, oldest left; height is geometry only */
export function bars(runs, opts = {}) {
  const list = runs.slice().sort((a, b) => Date.parse(a.started) - Date.parse(b.started));
  const top = Math.max(1, ...list.map((r) => r.checked.value || 0));
  const plot = el("div", "bars" + (list.length < 6 ? " bars--few" : "")); attr(plot, { role: "list" });
  for (const r of list) {
    const unknown = r.checked.value == null;
    const bar = el("div", "bar" + (unknown ? " bar--unknown" : "") + (r.outcome === "running" ? " bar--running" : "")); attr(bar, { role: "listitem" }); bar.tabIndex = 0;
    const fill = el("div", "bar__fill"); fill.style.height = unknown ? "28%" : Math.max(5, (r.checked.value / top) * 100) + "%";
    if (r.finds.value) { const f = el("div", "bar__finds"); f.style.height = Math.min(100, (r.finds.value / Math.max(1, r.checked.value || r.finds.value)) * 100) + "%"; fill.append(f); }
    bar.append(fill, el("span", "bar__day", day(r.started)));
    if (opts.values) bar.append(el("span", "bar__val", unknown ? "?" : n(r.checked), r.finds.value ? el("span", "bar__valf", " / ", n(r.finds)) : ""));
    const text = day(r.started) + ", " + hour(r.started) + ": " + (unknown ? reasonText(r.checked) : r.checked.value + " repositories checked") + (r.finds.value == null ? "" : ", " + r.finds.value + (r.finds.value === 1 ? " find" : " finds"));
    attr(bar, { "aria-label": text, title: text });
    plot.append(bar);
  }
  return plot;
}
export function legend() {
  const l = el("div", "legend");
  for (const [k, t] of [["checks", "Repositories checked"], ["finds", "Found"], ["unknown", "Not known"]]) l.append(el("span", "legend__k", el("i", "sw sw--" + k), t));
  return l;
}
export function latest(runs) {
  if (!runs.length) return null;
  const r = runs.slice().sort((a, b) => Date.parse(b.started) - Date.parse(a.started))[0];
  return el("p", "latest", "Latest check, " + day(r.started) + ": ", r.checked.value == null ? reasonText(r.checked) : [n(r.checked), " repositories checked"], r.finds.value == null ? "" : [", ", n(r.finds), r.finds.value === 1 ? " find" : " finds"]);
}
export function emptyBlock(title, text) { return el("div", "empty", el("h2", "", title), el("p", "ink2", text)); }
export function runningLine(c) { return [n(c.checked), " of ", n(c.total), " repositories read"]; }
export function resultRow(r) {
  const row = el("li", "res res--" + toneOf(r.state));
  row.append(mark(toneOf(r.state), w(STATE, r.state)), el("span", "res__name", r.repository), el("span", "res__state", w(STATE, r.state)), el("span", "res__finds", r.finds.value == null ? el("span", "chip", reasonText(r.finds)) : [n(r.finds), r.finds.value === 1 ? " find" : " finds"]));
  return row;
}
export { w, KIND, STEP, STATE, OUTCOME, SCOPE, REASON, ago, dur };
