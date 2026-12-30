/* Beacon: answer one question first, does anything leak right now. One calm column under a native toolbar. */
import { el, n, icon, attr, load, params, appearance, reasonText } from "../kit/dom.mjs";
import { STATES, homeModel, reposModel, rulesModel, checkModel, fact } from "../kit/model.mjs";
import { mark, bars, legend, latest, kindChips, stepLabel, stamp, whenFact, link, emptyBlock, runningLine, resultRow, verdictSub, w, KIND, STATE, REASON, SCOPE, ago } from "../kit/parts.mjs";

const NAV = [["home", "Home"], ["repositories", "Repositories"], ["rules", "Rules"]];

/* a link that keeps the state when the target screen knows it */
function go(text, target, state, cls) {
  const ok = state && (STATES[target] || []).includes(state);
  return link(text, target, ok ? state : null, cls);
}
function errorWords() {
  for (const b of [new URL("../../../../contract/samples/", import.meta.url), new URL("../../contract/samples/", import.meta.url)]) {
    try { const x = new XMLHttpRequest(); x.open("GET", new URL("error/engine_unavailable.json", b), false); x.send(); if (x.status === 200) return JSON.parse(x.responseText).error; } catch (e) { /* next */ }
  }
  return null;
}
const spinner = () => attr(el("span", "spin"), { "aria-hidden": "true" });
function checkButton(state, running, primary) {
  if (running) { const b = el("button", "btn btn--busy", spinner(), "Checking…"); b.disabled = true; b.setAttribute("aria-label", "Checking all repositories"); return b; }
  return go("Check all now", "check-all", state, "btn" + (primary ? " btn--primary" : ""));
}

/* the native window: system traffic lights, title in the toolbar, segmented control, status line at the bottom */
function shell(screen, state, body, status, running, current) {
  const lights = el("span", "lights", el("i", "lt lt--r"), el("i", "lt lt--y"), el("i", "lt lt--g")); lights.setAttribute("aria-hidden", "true");
  const seg = el("nav", "seg"); seg.setAttribute("aria-label", "Sections");
  for (const [id, label] of NAV) { const a = go(label, id, state, "seg__i" + (id === current ? " seg__i--on" : "")); if (id === current) a.setAttribute("aria-current", "page"); seg.append(a); }
  const bar = el("header", "toolbar", lights, el("p", "toolbar__title", "Spillproof"), seg, el("div", "toolbar__act", checkButton(state, running)));
  const win = el("div", "win", bar, el("main", "col", body), el("footer", "statusline", status));
  return el("div", "desk", win);
}
const statusLine = (generated, text) => [text ? text + " " : "", "Read ", stamp(generated), " UTC"].join("").replace(" UTC UTC", " UTC");

function runBanner(report) {
  const r = el("div", "runbar", spinner(), el("strong", "", "A full check is running."));
  if (report) r.append(el("span", "ink2", " ", runningLine({ checked: fact("report", report, "repositories_checked"), total: fact("report", report, "repositories_total") })));
  return attr(r, { role: "status" });
}

/* the one answer */
function answer(m, running, unread) {
  const v = m.verdict;
  let tone = v.tone, head, sub;
  if (running) { tone = "running"; head = [v.words]; sub = "A full check is running. The answer below is the last one that was read."; }
  else if (tone === "leak") { head = [n(v.count, "big"), " ", v.count.value === 1 ? "secret leaks now" : "secrets leak now"]; sub = "Start at the top of the list below."; }
  else if (unread) { tone = "unknown"; head = ["Not known"]; sub = [n(unread.count), unread.count.value === 1 ? " repository not read, so not known to be clear." : " repositories not read, so not known to be clear."]; }
  else if (tone === "unknown") { head = [v.reason === "no_record" || v.words === "Nothing checked yet" ? "No check has run yet" : v.words]; sub = v.reason && v.reason !== "no_record" ? w(REASON, v.reason) + "." : "Run a check to see where things stand."; }
  else { head = ["Nothing leaks"]; sub = verdictSub(v); }
  const h = el("h1", "verdict__text", head);
  const box = el("section", "verdict verdict--" + tone, mark(tone, tone === "leak" ? "Leak open" : tone === "clear" ? "Clear" : tone === "running" ? "Checking" : "Not known"), h, el("p", "verdict__sub", sub));
  box.setAttribute("aria-labelledby", "verdict");
  h.id = "verdict";
  if (tone === "unknown") box.append(el("div", "hatchrule", ""));
  return box;
}

function todo(m, repos, state) {
  const sec = el("section", "block"); sec.setAttribute("aria-labelledby", "todo");
  sec.append(el("h2", "block__h", "What to do next"));
  const list = el("ol", "todo");
  for (const l of m.leaks) {
    const target = l.step === "rerun_check" ? "check-all" : "repositories";
    list.append(el("li", "task task--leak", mark("leak", "Leak open"),
      el("div", "task__body", el("p", "task__name", l.repository), el("p", "task__meta", el("span", "chip chip--leak", w(KIND, l.kind)), " Open for ", ago(l.age.value))),
      go(stepLabel(l.step), target, state, "btn btn--primary")));
  }
  for (const r of repos.items.filter((x) => x.state === "unreadable" || x.state === "not_checked")) {
    list.append(el("li", "task", mark("unknown", w(STATE, r.state)),
      el("div", "task__body", el("p", "task__name", r.name), el("p", "task__meta", w(STATE, r.state), r.state === "unreadable" ? ", so not known to be clear" : "")),
      go(stepLabel(r.step), r.step === "rerun_check" ? "check-all" : "repositories", state, "btn btn--primary")));
  }
  if (list.children.length) sec.append(list);
  else sec.append(el("p", "ink2 calm", "Nothing to do."));
  sec.firstChild.id = "todo";
  return sec;
}

function figures(figs) {
  const g = el("dl", "figs");
  for (const f of figs) g.append(el("div", "fig", el("dt", "", f.label), el("dd", "", n(f.fact))));
  return g;
}

/* ------------------------------ screens ------------------------------ */
export function home(a, state) {
  const running = state === "check-running";
  const m = homeModel(a, { running });
  const repos = a.repositories ? reposModel(a) : { items: [] };
  const fixed = { label: "Leaks fixed", fact: fact("status", a.status, "totals.fixed", "totals.unknown_reason") };
  const col = el("div", "stack");
  if (running) col.append(runBanner(a.report));
  col.append(answer(m, running, m.unreadable && m.unreadable.count.value > 0 ? m.unreadable : null));
  if (!m.leaks.length && !running && m.verdict.tone !== "leak") col.append(el("div", "heroact", checkButton(state, false, true)));
  col.append(todo(m, repos, state));

  const ev = el("section", "block"); ev.setAttribute("aria-labelledby", "ev");
  const eh = el("h2", "block__h", "Evidence"); eh.id = "ev"; ev.append(eh);
  const chart = el("div", "card");
  chart.append(el("h3", "card__h", "Checks, recent days"));
  if (m.runs.length) { chart.append(bars(m.runs, { values: true }), legend(), latest(m.runs)); }
  else chart.append(emptyBlock("No check has run yet", "The chart fills in after the first check."));
  ev.append(chart, el("div", "card", el("h3", "card__h", "This week"), figures(m.figures.concat([fixed])), m.byKind.length ? el("p", "chips", kindChips(m.byKind)) : ""));
  if (repos.items.length) {
    const rc = el("div", "card", el("h3", "card__h", "Repositories"));
    const ul = el("ul", "mini");
    for (const r of repos.items) ul.append(el("li", "mini__r", mark(r.state === "leak_open" ? "leak" : r.state === "clear" ? "clear" : "unknown", w(STATE, r.state)), el("span", "mini__n", r.name), el("span", "mini__s", w(STATE, r.state))));
    rc.append(ul, go("See all repositories", "repositories", state, "more"));
    ev.append(rc);
  }
  col.append(ev);
  return shell("home", state, col, statusLine(a.status.generated_at, ""), running, "home");
}

export function repositories(a, state) {
  const running = state === "check-running";
  const m = reposModel(a, { running });
  const hm = homeModel(a, { running });
  const unread = hm.unreadable && hm.unreadable.count.value > 0 ? hm.unreadable : null;
  const col = el("div", "stack");
  if (running) col.append(runBanner(null));
  const tone = running ? "running" : hm.verdict.tone === "leak" ? "leak" : unread || hm.verdict.tone === "unknown" ? "unknown" : "clear";
  const head = el("section", "verdict verdict--small verdict--" + tone, mark(tone, tone === "leak" ? "Leak open" : tone === "clear" ? "Clear" : tone === "running" ? "Checking" : "Not known"));
  const h = el("h1", "verdict__text verdict__text--small", "Repositories"); head.append(h);
  const sentence = el("p", "verdict__sub");
  if (!m.items.length) sentence.append(a.status.leaking_now.state === "unknown" ? "No check has run yet, so no repository is known." : "No repository is listed yet.");
  else { sentence.append(n(m.total), " watched: "); m.byState.forEach((s, i) => sentence.append(i ? ", " : "", n(s.count), " ", w(STATE, s.state).toLowerCase())); sentence.append("."); }
  head.append(sentence);
  if (unread) head.append(el("p", "verdict__warn", n(unread.count), unread.count.value === 1 ? " repository not read, so not known to be clear." : " repositories not read, so not known to be clear."));
  col.append(head);
  const sec = el("section", "block"); sec.setAttribute("aria-label", "Repository list");
  if (!m.items.length) sec.append(emptyBlock(a.status.leaking_now.state === "unknown" ? "No check has run yet" : "No repositories yet", "Run a check and the repositories it reads appear here."));
  else {
    const ul = el("ul", "repos");
    for (const r of m.items) {
      const tone2 = r.state === "leak_open" ? "leak" : r.state === "clear" ? "clear" : "unknown";
      const li = el("li", "repo repo--" + tone2, mark(tone2, w(STATE, r.state)),
        el("div", "repo__body", el("p", "task__name", r.name),
          el("p", "task__meta", el("strong", "st st--" + tone2, w(STATE, r.state)), " · Last check: ", whenFact(r.last, r.lastReason), r.finds.value == null ? "" : [" · ", n(r.finds), r.finds.value === 1 ? " find" : " finds"]),
          r.kinds.length ? el("p", "chips", kindChips(r.kinds)) : ""));
      if (r.step) li.append(go(stepLabel(r.step), r.step === "rerun_check" ? "check-all" : "repositories", state, "btn" + (r.state === "clear" ? "" : " btn--primary")));
      ul.append(li);
    }
    sec.append(ul);
  }
  col.append(sec);
  return shell("repositories", state, col, statusLine(a.status.generated_at, ""), running, "repositories");
}

export function rules(a, state) {
  const m = rulesModel(a);
  const col = el("div", "stack");
  const head = el("section", "verdict verdict--small verdict--clear", mark("clear", "Rules"), el("h1", "verdict__text verdict__text--small", "Rules"), el("p", "verdict__sub", "What every check looks for. Nothing here changes by itself."));
  head.className = "verdict verdict--small verdict--plain";
  head.firstChild.remove();
  col.append(head);
  const sec = el("section", "block"); sec.setAttribute("aria-label", "Checks");
  const ul = el("ul", "rules");
  for (const c of m.checks) ul.append(el("li", "rule", el("span", "rule__tick", icon("check", 14)), el("span", "", c.text)));
  sec.append(el("h2", "block__h", "Checks that run"), ul);
  col.append(sec);
  const pl = m.list, known = pl.state && pl.state !== "unknown";
  const label = pl.state === "in_use" ? "In use" : pl.state === "not_in_use" ? "Not in use" : "Not known";
  const words = pl.state === "in_use" ? "Your private words are looked for in every check." : pl.state === "not_in_use" ? "No private list is set, so private words are not looked for." : (pl.unknown_reason ? w(REASON, pl.unknown_reason) + ", so it is not known whether the private list is in use." : "It is not known whether the private list is in use.");
  const ps = el("section", "block"); ps.setAttribute("aria-label", "Private list");
  ps.append(el("h2", "block__h", "Private list"), el("div", "card plist" + (pl.state === "not_in_use" ? " plist--plain" : ""), pl.state === "not_in_use" ? "" : mark(pl.state === "in_use" ? "clear" : "unknown", label), el("div", "", el("p", "task__name", label), el("p", "ink2", words))));
  col.append(ps);
  return shell("rules", state, col, statusLine(a.rules.generated_at, ""), false, "rules");
}

export function menuBar(a, state) {
  const running = state === "check-running";
  const m = homeModel(a, { running });
  const unread = m.unreadable && m.unreadable.count.value > 0 ? m.unreadable : null;
  let tone = running ? "running" : m.verdict.tone === "leak" ? "leak" : unread ? "unknown" : m.verdict.tone;
  const noRecord = !running && !unread && tone === "unknown";
  let line, sub;
  if (running) { line = ["Checking now"]; sub = "The answer below is the last one read."; }
  else if (tone === "leak") { line = [n(m.verdict.count, "big"), m.verdict.count.value === 1 ? " secret leaks now" : " secrets leak now"]; sub = m.leaks.length ? [m.leaks[0].repository, ": ", stepLabel(m.leaks[0].step)] : ""; }
  else if (unread) { line = ["Not known"]; sub = [n(unread.count), unread.count.value === 1 ? " repository not read, so not known to be clear." : " repositories not read, so not known to be clear."]; }
  else if (noRecord) { line = ["No check has run yet"]; sub = "Run a check to see where things stand."; }
  else { line = ["Nothing leaks"]; sub = "Clear at the last check."; }
  const extra = el("span", "extra" + (tone === "leak" ? " extra--leak" : "") + " extra--sel");
  extra.setAttribute("aria-label", tone === "leak" ? "Spillproof, open leaks" : "Spillproof, " + (running ? "checking" : tone === "clear" ? "clear" : "not known"));
  extra.append(icon(tone === "leak" ? "leak" : tone === "clear" ? "check" : tone === "running" ? "run" : "unknown", 16));
  if (tone === "leak") extra.append(n(m.verdict.count));
  else if (tone === "unknown") extra.append(el("span", "unk"));
  else if (running) extra.append(spinner());
  const bar = el("div", "menubar", el("span", "menubar__app", "Finder"), el("span", "menubar__sp"), extra);
  const pop = el("div", "pop pop--b");
  pop.append(el("div", "pop__head", mark(tone, tone === "leak" ? "Leak open" : tone === "clear" ? "Clear" : tone === "running" ? "Checking" : "Not known"), el("div", "", el("p", "pop__line pop__line--" + tone, line), el("p", "ink2 small", sub))));
  pop.append(el("hr"));
  const chk = running ? (() => { const b = el("button", "pop__item pop__item--busy", el("span", "", spinner(), " Checking…")); b.disabled = true; return b; })() : go("", "check-all", state, "pop__item");
  if (!running) chk.append(el("span", "", "Check all now"));
  pop.append(chk, go("", "home", state, "pop__item"), el("hr"), el("p", "pop__foot", statusLine(a.status.generated_at, "")));
  pop.children[pop.children.length - 3].append(el("span", "", "Open Spillproof"));
  return el("div", "desk desk--menu", bar, pop);
}

export function checkAll(a, state) {
  const m = checkModel(a);
  const running = m.running;
  const unreadN = m.unreadable.value > 0;
  let tone, head, sub, body = [];
  if (a.src.first || (!m.done && !running && state === "before-first")) { tone = "unknown"; head = "No check has run yet"; sub = "Check all now reads every repository you watch."; }
  else if (running) { tone = "running"; head = "Checking…"; sub = m.action && m.action.result === "already_running" ? "A check was already running, so no second one was started." : "Reading the repositories one by one."; }
  else if (m.state === "failed") { tone = "unknown"; head = "The check did not finish"; sub = ""; }
  else if (unreadN) { tone = "unknown"; head = "Not known"; sub = [n(m.unreadable), m.unreadable.value === 1 ? " repository not read, so not known to be clear." : " repositories not read, so not known to be clear."]; }
  else if (m.finds.value > 0) { tone = "leak"; head = [n(m.finds, "big"), m.finds.value === 1 ? " secret found" : " secrets found"]; sub = "Open Home for what to do next."; }
  else if (m.finds.value === 0) { tone = "clear"; head = "Nothing leaks"; sub = "Every repository was read and none leaks."; }
  else { tone = "unknown"; head = "Not known"; sub = reasonText(m.finds) + "."; }
  const h = el("h1", "verdict__text", head); h.id = "verdict";
  const box = el("section", "verdict verdict--" + tone, mark(tone, tone === "leak" ? "Leak open" : tone === "clear" ? "Clear" : tone === "running" ? "Checking" : "Not known"), h, el("p", "verdict__sub", sub));
  box.setAttribute("aria-labelledby", "verdict");
  if (tone === "unknown") box.append(el("div", "hatchrule"));
  const col = el("div", "stack");
  if (running) col.append(runBanner(a.report));
  col.append(box);
  if (m.state === "failed") {
    const e = errorWords();
    col.append(el("div", "card failure", attr(el("p", "task__name", e ? e.sentence : w(REASON, "engine_unavailable")), { role: "alert" }), el("p", "ink2", e ? e.next_step : ""),
      el("p", "ink2", "Read before it stopped: ", runningLine(m)), go("Try again", "check-all", null, "btn btn--primary")));
  } else if (running) {
    const p = el("progress", "prog"); p.max = m.total.value; p.value = m.checked.value; p.setAttribute("aria-label", "Repositories read");
    col.append(el("div", "card", p, el("p", "ink2", runningLine(m))));
  } else if (a.src.first) {
    col.append(el("div", "heroact", checkButton(state, false, true)));
  } else {
    col.append(el("div", "heroact", checkButton(state, false, true), el("span", "ink2 small", "Started ", stamp(m.started), " UTC · ", w(SCOPE, m.scope))));
  }
  if (m.results.length) {
    const sec = el("section", "block"); sec.setAttribute("aria-label", "Results");
    sec.append(el("h2", "block__h", "Result for each repository"), el("ul", "results", m.results.map(resultRow)));
    col.append(sec);
  }
  return shell("check-all", state, col, statusLine(a.report.generated_at, ""), running, null);
}

const SCREENS = { home, repositories, rules, "menu-bar": menuBar, "check-all": checkAll };
export async function boot({ screen }) {
  const state = params().state || null;
  if (state === "light" || state === "dark") appearance(state);
  const a = await load(screen, state);
  const root = document.getElementById("app");
  if (!(a.status || a.rules || a.report)) { root.append(el("div", "banner", "The answer of the engine could not be read.")); return; }
  root.append(SCREENS[screen](a, state));
}
