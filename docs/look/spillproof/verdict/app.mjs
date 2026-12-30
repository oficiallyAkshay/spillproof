/* Direction 1, Verdict. Idea: the window answers one question first, "does anything leak right now?",
   then lists what to fix, in the order to fix it. A Mac window with a sidebar. */
import { el, n, icon, attr, load, params, appearance, failed, reasonText } from "../kit/dom.mjs";
import { homeModel, reposModel, rulesModel, checkModel } from "../kit/model.mjs";
import * as P from "../kit/parts.mjs";
const { w, KIND, STEP, STATE, OUTCOME, SCOPE, REASON } = P;

function windowShell(active, title, a, state, body, extra) {
  const st = a.status, rp = a.repositories;
  const side = el("nav", "side"); attr(side, { "aria-label": "Spillproof" });
  side.append(el("div", "side__brand", icon("shield", 18), el("span", "", "Spillproof")));
  const items = [["home", "Home", "home", null], ["repositories", "Repositories", "repos", rp ? rp.totals.repositories : null], ["rules", "Rules", "rules", null]];
  for (const [id, label, ic, count] of items) {
    const a2 = el("a", "side__item" + (id === active ? " is-on" : ""), icon(ic), el("span", "side__label", label));
    a2.href = "?screen=" + id + (state ? "&state=" + state : ""); attr(a2, { "aria-label": label });
    if (id === active) a2.setAttribute("aria-current", "page");
    if (count != null) a2.append(n({ value: count, reason: null }, "side__count"));
    side.append(a2);
  }
  side.append(el("div", "side__foot", P.link("Check all now", "check-all", state === "check-running" ? "running" : "idle", "btn btn--primary btn--wide")));
  const main = el("main", "main");
  main.append(el("header", "bar-top", el("h1", "bar-top__title", title), el("span", "grow"), extra === undefined ? P.link("Check all now", "check-all", state === "check-running" ? "running" : "idle", "btn btn--primary bar-top__go") : extra), el("div", "page", ...body));
  return el("div", "win", side, main);
}

async function home(root, a, st, state) {
  const m = homeModel(a, { running: a.src.running });
  const v = m.verdict;
  const verdict = el("section", "verdict verdict--" + v.tone, P.mark(v.tone, v.words), el("div", "", el("h2", "verdict__line", ...P.verdictText(v)), el("p", "verdict__sub ink2", P.verdictSub(v))));
  const figs = el("section", "figs");
  for (const f of m.figures) figs.append(el("div", "fig" + (f.label === "Open now" && f.fact.value ? " fig--leak" : ""), el("div", "fig__v", n(f.fact)), el("div", "fig__l", f.label, f.fact.value == null ? ": " + reasonText(f.fact).toLowerCase() : "")));
  const body = [verdict];
  if (m.unreadable && m.unreadable.count.value) body.push(el("div", "banner banner--row", icon("unknown", 20), el("span", "", n(m.unreadable.count), m.unreadable.count.value === 1 ? " repository cannot be read." : " repositories cannot be read."), P.link("Allow reading", "repositories", state, "btn")));
  body.push(figs);
  if (m.runs.length) {
    body.push(el("section", "block", el("h2", "h2", "Checks over time"), P.bars(m.runs), P.legend(), P.latest(m.runs), el("div", "chips", ...P.kindChips(m.byKind))));
  } else body.push(P.emptyBlock(v.tone === "unknown" && !v.reason ? "Nothing checked yet" : "No checks to show", v.reason ? w(REASON, v.reason) + "." : "A check appears here after the first run."));
  if (m.leaks.length) {
    const list = el("ul", "fix");
    for (const l of m.leaks) list.append(el("li", "fix__row", P.mark("leak", "Leak open"), el("div", "fix__main", el("strong", "", l.repository), el("span", "ink2", " " + w(KIND, l.kind))), el("span", "ink2", "Open for ", P.ago(l.age.value)), el("span", "btn", P.stepLabel(l.step))));
    body.push(el("section", "block", el("h2", "h2", "Fix first"), list));
  }
  root.append(windowShell("home", "Home", a, state, body));
}

function repositories(root, a, st, state) {
  const m = reposModel(a, { running: a.src.running });
  const body = [];
  const leak = m.byState.find((x) => x.state === "leak_open");
  body.push(el("section", "verdict verdict--" + (leak ? "leak" : "clear"), P.mark(leak ? "leak" : "clear", leak ? "Leak open" : "Clear"),
    el("div", "", el("h2", "verdict__line", leak ? [n(leak.count, "big"), leak.count.value === 1 ? " repository leaks now" : " repositories leak now"] : [n(m.total, "big"), " repositories watched"]),
      el("p", "verdict__sub ink2", leak ? "Fix first." : "No repository has an open leak."))));
  const split = el("div", "split"); attr(split, { role: "img", "aria-label": m.byState.map((x) => w(STATE, x.state) + " " + x.count.value).join(", ") });
  for (const x of m.byState) { const s = el("i", "split__seg split__seg--" + P.toneOf(x.state)); s.style.flexGrow = x.count.value; split.append(s); }
  if (m.byState.length) body.push(split, el("div", "legend", ...m.byState.map((x) => el("span", "legend__k", el("i", "sw sw--" + P.toneOf(x.state)), w(STATE, x.state) + " ", n(x.count)))));
  if (!m.items.length) body.push(P.emptyBlock("No repository is watched yet.", "A repository appears here after its first check."));
  for (const s of ["leak_open", "unreadable", "not_checked", "clear"]) {
    const items = m.items.filter((r) => r.state === s); if (!items.length) continue;
    const ul = el("ul", "repos");
    for (const r of items) ul.append(el("li", "repo repo--" + P.toneOf(s), P.mark(P.toneOf(s), w(STATE, s)), el("div", "repo__main", el("strong", "", r.name), el("div", "", ...P.kindChips(r.kinds))), el("span", "repo__when ink2", r.last.value ? ["Checked ", P.stamp(r.last.value)] : P.whenFact(r.last, r.lastReason)), el("span", "repo__finds", n(r.finds), r.finds.value == null ? "" : r.finds.value === 1 ? " find" : " finds"), r.step ? el("span", "btn", P.stepLabel(r.step)) : el("span")));
    body.push(el("section", "block", el("h2", "h2", w(STATE, s)), ul));
  }
  root.append(windowShell("repositories", "Repositories", a, state, body));
}

function rules(root, a, st, state) {
  const m = rulesModel(a);
  const l = m.list;
  const sentence = l.state === "in_use" ? "Your private list is in use." : l.state === "not_in_use" ? "Your private list is not in use. Words of your own are not looked for." : "Not known whether your private list is in use.";
  const body = [el("section", "verdict verdict--" + (l.state === "unknown" ? "unknown" : "clear"), P.mark(l.state === "unknown" ? "unknown" : "clear", sentence), el("div", "", el("h2", "verdict__line", sentence), l.state === "unknown" ? el("p", "verdict__sub ink2", w(REASON, l.unknown_reason) + ".") : ""))];
  const ul = el("ul", "rules");
  for (const c of m.checks) ul.append(el("li", "rule", el("strong", "", w(KIND, c.id)), el("span", "ink2", c.text)));
  body.push(el("section", "block", el("h2", "h2", "What it looks for"), ul));
  root.append(windowShell("rules", "Rules", a, state, body));
}

function menuBar(root, a, st, state) {
  const m = homeModel(a, { running: a.src.running });
  const v = m.verdict, c = a.report ? checkModel(a) : null;
  const bar = el("div", "menubar", el("span", "extra extra--sel" + (v.tone === "leak" ? " extra--leak" : ""), icon(v.tone === "leak" ? "leak" : v.tone === "clear" ? "check" : v.tone === "running" ? "run" : "unknown", 16), v.tone === "leak" ? n(v.count) : "", v.tone === "running" && c ? [n(c.checked), "/", n(c.total)] : ""));
  const pop = el("div", "pop");
  pop.append(el("div", "pop__head", P.mark(v.tone, v.words), el("div", "", el("strong", "", ...P.verdictText(v)), el("div", "ink2", v.tone === "leak" ? "Open Spillproof to fix it." : P.verdictSub(v)))));
  if (c && v.tone === "running") pop.append(el("p", "ink2 pop__line", ...P.runningLine(c)));
  if (m.unreadable && m.unreadable.count.value) pop.append(el("p", "ink2 pop__line", n(m.unreadable.count), m.unreadable.count.value === 1 ? " repository not read, so not known to be clear" : " repositories not read, so not known to be clear"));
  pop.append(el("hr"), el("div", "pop__item", "Open Spillproof"), attr(el("div", "pop__item", v.tone === "running" ? "Check running…" : "Check all now"), v.tone === "running" ? { "aria-disabled": "true" } : {}), el("hr"), el("div", "pop__item", "Quit Spillproof"));
  root.append(el("div", "desk", bar, pop));
}

function checkAll(root, a, st, state) {
  const c = checkModel(a);
  const body = [];
  const tone = c.running ? "running" : c.state === "failed" ? "unknown" : c.state === "finished" ? (c.finds.value ? "leak" : "clear") : "unknown";
  const title = c.running ? (a.action && a.action.result === "joined" ? "A check is already running. You joined it." : "Checking now") : a.src.first ? "No check has run yet" : c.state === "failed" ? "The check did not finish" : c.finds.value ? [n(c.finds, "big"), c.finds.value === 1 ? " leak found" : " leaks found"] : "Nothing leaks";
  body.push(el("section", "verdict verdict--" + tone, P.mark(tone, "Check"), el("div", "", el("h2", "verdict__line", ...[].concat(title)), el("p", "verdict__sub ink2", c.running ? P.runningLine(c) : ["Finished ", c.finished.value ? P.stamp(c.finished.value) : reasonText(c.finished), "."]))));
  if (c.running || c.state === "failed") {
    const prog = el("div", "prog" + (c.checked.value ? "" : " prog--none")); attr(prog, { role: "progressbar", "aria-label": "Repositories read" });
    const f = el("i", "prog__fill"); f.style.width = c.checked.value && c.total.value ? (c.checked.value / c.total.value) * 100 + "%" : "0%"; prog.append(f);
    body.push(prog);
  }
  if (c.action) body.push(el("p", "ink2", "Action ", c.action.action, ", run ", c.action.runId));
  if (c.results.length) { const ul = el("ul", "resl"); c.results.forEach((r) => ul.append(P.resultRow(r))); body.push(el("section", "block", el("h2", "h2", "Repositories"), ul)); }
  const btns = el("div", "btns");
  if (c.running) btns.append(el("span", "btn", icon("stop"), "Stop check"), P.link("Keep watching", "home", "check-running"));
  else btns.append(el("span", "btn btn--primary", icon("run"), c.state === "failed" ? "Check again" : "Check all now"), P.link("Open Repositories", "repositories", "full"));
  body.push(btns);
  root.append(windowShell("check", "Check all now", a, state, body));
}

export async function boot({ screen }) {
  const { state } = params();
  const root = document.getElementById("app");
  const a = await load(screen, state);
  appearance(a.src.appearance);
  const need = { home: ["status", "runs", "repositories"], repositories: ["status", "repositories"], rules: ["rules"], "menu-bar": ["status"], "check-all": ["report"] }[screen] || [];
  if (need.some((k) => !a[k])) return failed(root);
  ({ home, repositories, rules, "menu-bar": menuBar, "check-all": checkAll }[screen] || home)(root, a, null, state);
}
