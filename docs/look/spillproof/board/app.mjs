/* Direction 2, Board. Idea: the repository is the unit. Every repository is a tile and the tiles sit in
   columns by what you must do: Fix now, Look at, Clear. No sidebar: a toolbar with a segmented control. */
import { el, n, icon, attr, load, params, appearance, failed, reasonText } from "../kit/dom.mjs";
import { homeModel, reposModel, rulesModel, checkModel } from "../kit/model.mjs";
import * as P from "../kit/parts.mjs";
const { w, KIND, STEP, STATE, REASON } = P;

function shell(active, a, state, body, title) {
  const seg = el("nav", "seg"); attr(seg, { "aria-label": "Spillproof" });
  for (const [id, label] of [["home", "Home"], ["repositories", "Repositories"], ["rules", "Rules"]]) {
    const x = el("a", "seg__b" + (id === active ? " is-on" : ""), label); x.href = "?screen=" + id + (state ? "&state=" + state : ""); if (id === active) x.setAttribute("aria-current", "page"); seg.append(x);
  }
  const bar = el("header", "tool", el("span", "tool__name", icon("shield", 16), "Spillproof"), seg, el("span", "grow"), P.link("Check all now", "check-all", state === "check-running" ? "running" : "idle", "btn btn--primary"));
  return el("div", "frame", bar, el("main", "board-page", title ? el("h1", "sr", title) : "", ...body));
}
const tile = (r) => el("li", "tile tile--" + P.toneOf(r.state), el("div", "tile__top", P.mark(P.toneOf(r.state), w(STATE, r.state)), el("strong", "tile__name", r.name)), el("div", "tile__kinds", ...P.kindChips(r.kinds)),
  el("div", "tile__meta ink2", r.last.value ? ["Checked ", P.stamp(r.last.value)] : reasonText(r.last)), el("div", "tile__foot", r.finds.value == null ? el("span", "ink", "Finds not known") : el("span", "", n(r.finds), r.finds.value === 1 ? " find" : " finds"), r.step ? el("span", "btn", P.stepLabel(r.step)) : ""));

function columns(m) {
  const cols = [["Fix now", ["leak_open"]], ["Look at", ["unreadable", "not_checked"]], ["Clear", ["clear"]]];
  const wrap = el("div", "cols");
  for (const [title, states] of cols) {
    const items = m.items.filter((r) => states.includes(r.state));
    const counts = m.byState.filter((x) => states.includes(x.state));
    const ul = el("ul", "tiles");
    items.forEach((r) => ul.append(tile(r)));
    if (!items.length) ul.append(el("li", "tile tile--none ink2", states[0] === "leak_open" ? "Nothing to fix." : states[0] === "clear" ? "Nothing clear yet." : "Nothing to look at."));
    wrap.append(el("section", "col", el("h2", "col__h", title, counts.map((c) => el("span", "col__n", counts.length > 1 ? w(STATE, c.state) + " " : "", n(c.count)))), ul));
  }
  return wrap;
}

function home(root, a, state) {
  const m = homeModel(a, { running: a.src.running }), rm = reposModel(a);
  const v = m.verdict;
  const strip = el("section", "strip strip--" + v.tone, P.mark(v.tone, v.words), el("h2", "strip__line", ...P.verdictText(v)));
  for (const f of m.figures) strip.append(el("span", "strip__f", el("span", "strip__v", n(f.fact)), el("span", "ink2", " " + f.label.toLowerCase())));
  const body = [strip];
  if (m.runs.length) body.push(el("section", "runs", el("h2", "h2", "Checks"), P.bars(m.runs, { values: true }), P.legend(), P.latest(m.runs)));
  body.push(rm.items.length ? columns(rm) : P.emptyBlock("No repository is watched yet.", v.reason ? w(REASON, v.reason) + "." : "A repository appears here after its first check."));
  root.append(shell("home", a, state, body, "Home"));
}
function repositories(root, a, state) {
  const m = reposModel(a);
  const head = el("div", "thead", ...["", "Repository", "State", "Last check", "Finds", "Next step"].map((t) => el("span", "", t)));
  const ul = el("ul", "table");
  for (const r of m.items) ul.append(el("li", "trow trow--" + P.toneOf(r.state), P.mark(P.toneOf(r.state), w(STATE, r.state)), el("strong", "", r.name), el("span", "", w(STATE, r.state)), el("span", "ink2", r.last.value ? P.stamp(r.last.value) : reasonText(r.last)), el("span", "", n(r.finds)), r.step ? el("span", "btn", P.stepLabel(r.step)) : el("span")));
  const sum = el("p", "sumline", n(m.total, "big"), " repositories. ", m.byState.map((x) => el("span", "sumline__s", w(STATE, x.state) + " ", n(x.count))));
  root.append(shell("repositories", a, state, [sum, m.items.length ? el("div", "tablewrap", head, ul) : P.emptyBlock("No repository is watched yet.", "A repository appears here after its first check.")], "Repositories"));
}
function rules(root, a, state) {
  const m = rulesModel(a), l = m.list;
  const note = l.state === "in_use" ? "Your private list is in use." : l.state === "not_in_use" ? "Your private list is not in use. Words of your own are not looked for." : ["Not known whether your private list is in use: ", w(REASON, l.unknown_reason).toLowerCase(), "."];
  const grid = el("ul", "cards");
  for (const c of m.checks) grid.append(el("li", "card", el("strong", "", w(KIND, c.id)), el("p", "ink2", c.text)));
  root.append(shell("rules", a, state, [el("p", "note note--" + l.state, note), grid], "Rules"));
}
function menuBar(root, a, state) {
  const m = homeModel(a, { running: a.src.running }), v = m.verdict, c = a.report ? checkModel(a) : null;
  const bar = el("div", "menubar", el("span", "extra extra--sel" + (v.tone === "leak" ? " extra--leak" : ""), icon(v.tone === "leak" ? "leak" : v.tone === "clear" ? "check" : v.tone === "running" ? "run" : "unknown"), v.tone === "leak" ? n(v.count) : ""));
  const pop = el("div", "pop");
  const chips = el("div", "pop__chips"); for (const f of m.figures.slice(2)) chips.append(el("span", "chip" + (f.label === "Open now" && f.fact.value ? " chip--leak" : ""), f.label + " ", n(f.fact)));
  pop.append(el("div", "pop__title", el("strong", "", ...P.verdictText(v))), chips);
  if (c && v.tone === "running") pop.append(el("p", "ink2 pop__line", ...P.runningLine(c)));
  for (const l of m.leaks) pop.append(el("div", "pop__item", el("span", "", l.repository), el("span", "ink2", P.stepLabel(l.step))));
  if (m.unreadable && m.unreadable.count.value) pop.append(el("p", "ink2 pop__line", n(m.unreadable.count), m.unreadable.count.value === 1 ? " repository not read, so not known to be clear" : " repositories not read, so not known to be clear"));
  pop.append(el("hr"), el("div", "pop__item", "Open Spillproof"), attr(el("div", "pop__item", v.tone === "running" ? "Check running…" : "Check all now"), v.tone === "running" ? { "aria-disabled": "true" } : {}), el("div", "pop__item", "Quit Spillproof"));
  root.append(el("div", "desk", bar, pop));
}
function checkAll(root, a, state) {
  const c = checkModel(a);
  const tone = c.running ? "running" : c.state === "failed" ? "unknown" : c.finds.value ? "leak" : "clear";
  const head = el("section", "strip strip--" + tone, P.mark(tone, "Check"), el("h2", "strip__line", c.running ? (a.action && a.action.result === "joined" ? "You joined the running check" : "Checking now") : a.src.first ? "No check has run yet" : c.state === "failed" ? "The check did not finish" : c.finds.value ? [n(c.finds, "big"), c.finds.value === 1 ? " leak found" : " leaks found"] : "Nothing leaks"), el("span", "strip__f", el("span", "strip__v", ...P.runningLine(c))));
  const tiles = el("ul", "tiles tiles--wide");
  if (c.results.length) c.results.forEach((r) => tiles.append(el("li", "tile tile--" + P.toneOf(r.state), el("div", "tile__top", P.mark(P.toneOf(r.state), w(STATE, r.state)), el("strong", "tile__name", r.repository)), el("div", "tile__foot", el("span", "ink2", w(STATE, r.state)), r.finds.value == null ? el("span", "chip", reasonText(r.finds)) : el("span", "", n(r.finds), r.finds.value === 1 ? " find" : " finds")))));
  else tiles.append(el("li", "tile tile--none ink2", "Waiting for the first repository to be read."));
  const btns = el("div", "btns", c.running ? [el("span", "btn", icon("stop"), "Stop check"), P.link("Keep watching", "home", "check-running")] : [el("span", "btn btn--primary", icon("run"), c.state === "failed" ? "Check again" : "Check all now"), P.link("Open Repositories", "repositories", "full")]);
  root.append(shell("check", a, state, [head, tiles, btns], "Check all now"));
}
export async function boot({ screen }) {
  const { state } = params(); const root = document.getElementById("app");
  const a = await load(screen, state); appearance(a.src.appearance);
  const need = { home: ["status", "runs", "repositories"], repositories: ["status", "repositories"], rules: ["rules"], "menu-bar": ["status"], "check-all": ["report"] }[screen] || [];
  if (need.some((k) => !a[k])) return failed(root);
  ({ home, repositories, rules, "menu-bar": menuBar, "check-all": checkAll }[screen] || home)(root, a, state);
}
