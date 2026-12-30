/* Lattice direction. The home of the app is a lattice: one row per check (or per repository), one column per kind of leak.
   The contract carries no value per repository per check, so rows are checks (runs) or repositories, columns are kinds,
   read from finds.by_kind. A cell is filled ink (checked, clear), alert red with its count (found), hatched with a dashed edge
   (not known) or an empty outline (not looked for). Shape and pattern carry the meaning as well as colour. */
import { el, n, icon, attr, load, params, appearance, failed, reasonText } from "../kit/dom.mjs";
import { homeModel, reposModel, rulesModel, checkModel, fact, kinds, STATES } from "../kit/model.mjs";
import { link, stamp, stepLabel, w, KIND, STEP, STATE, OUTCOME, SCOPE, REASON, ago } from "../kit/parts.mjs";

const KCOLS = Object.keys(KIND);
const SHORT = { key: "Key", address: "Address", file: "File", old_history: "History", private_word: "Word", repo_name: "Repo name", contact: "Contact" };
const PRIVATE = { in_use: "In use", not_in_use: "Not in use", unknown: "Not known" };
const NAV = [["home", "Home", "home"], ["repositories", "Repositories", "repos"], ["rules", "Rules", "rules"]];
const TITLE = { home: "Home", repositories: "Repositories", rules: "Rules", "check-all": "Check all now", "menu-bar": "Menu bar" };
const cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0);

/* ---------- cells ---------- */
function cell(tone, label, inner) {
  const c = el("span", "cell cell--" + tone, inner);
  return attr(c, { role: "img", "aria-label": label, title: label });
}
const td = (...k) => el("td", "lt__c", ...k);
function kindCells(finds, list, who) {
  return KCOLS.map((k) => {
    const hit = list.find((x) => x.kind === k);
    if (finds.value == null) return td(cell("unknown", who + ", " + w(KIND, k) + ": not known. " + reasonText(finds) + "."));
    if (hit) return td(cell("leak", who + ", " + w(KIND, k) + ": found, " + hit.count.value, n(hit.count)));
    return td(cell("clear", who + ", " + w(KIND, k) + ": checked, clear", icon("check", 16)));
  });
}
function legend(withOutline) {
  const l = el("ul", "legend"); attr(l, { "aria-label": "How to read a square" });
  const items = [["clear", icon("check", 14), "Checked, clear"], ["leak", "", "Found, with its count"], ["unknown", "", "Not known"]];
  if (withOutline) items.push(["none", "", "Not looked for"]);
  for (const [t, g, text] of items) l.append(el("li", "legend__k", el("span", "cell cell--" + t + " cell--sm", g), text));
  return l;
}
function headRow(first, extra = []) {
  const tr = el("tr");
  tr.append(el("th", "lt__corner", attr(el("span", "", first), {})));
  KCOLS.forEach((k) => { const h = el("th", "lt__k", SHORT[k]); h.scope = "col"; attr(h, { title: w(KIND, k) }); tr.append(h); });
  extra.forEach((x) => { const h = el("th", "lt__x", x); h.scope = "col"; tr.append(h); });
  return tr;
}
function lattice(caption, first, extra, rows) {
  const t = el("table", "lt");
  const cap = el("caption", "sr", caption);
  const hd = el("thead", "", headRow(first, extra)), bd = el("tbody", "", rows);
  t.append(cap, hd, bd);
  const wrap = el("div", "lt__wrap"); wrap.tabIndex = 0; attr(wrap, { role: "region", "aria-label": caption }); wrap.append(t);
  return wrap;
}
const rowHead = (...k) => { const h = el("th", "lt__r", ...k); h.scope = "row"; return h; };

/* ---------- verdict ---------- */
function judge(m) {
  const v = m.verdict, un = m.unreadable;
  if (v.tone === "running" || v.tone === "leak") return v;
  if (un) return { tone: "unknown", words: "Not known to be clear", unread: un };
  if (v.tone === "unknown") return { tone: "unknown", words: v.reason && v.reason !== "no_record" ? v.words : "No check has run yet", reason: v.reason };
  return v;
}
function unreadWords(un) {
  return [un.count.value === 1 ? "One" : n(un.count), un.count.value === 1 ? " repository not read, so not known to be clear." : " repositories not read, so not known to be clear."];
}
function verdictBar(m, extra) {
  const v = judge(m);
  const tone = v.tone;
  const head = el("div", "vb__head");
  const glyph = tone === "running" ? el("span", "spin spin--lg") : el("span", "mark mark--" + tone, icon(tone === "leak" ? "leak" : tone === "clear" ? "check" : "unknown"));
  if (tone === "running") attr(glyph, { role: "img", "aria-label": "Checking now" });
  else attr(glyph, { role: "img", "aria-label": tone === "leak" ? "Leak open" : tone === "clear" ? "Clear" : "Not known" });
  const text = el("div", "vb__text");
  let main, sub;
  if (tone === "leak") { main = [n(v.count, "vb__n"), " ", v.count.value === 1 ? "secret leaks now" : "secrets leak now"]; sub = "Fix the first one on the list."; }
  else if (tone === "running") { main = "Checking now"; sub = "A full check is running. The squares below are from earlier checks."; }
  else if (tone === "clear") { main = "Nothing leaks"; sub = "Clear at the last check."; }
  else if (v.unread) { main = "Not known to be clear"; sub = unreadWords(v.unread.count ? v.unread : m.unreadable); }
  else { main = v.words; sub = v.reason ? w(REASON, v.reason) + "." : "Run a check to see where things stand."; if (v.words === "No check has run yet") sub = "Run a check to see where things stand."; }
  text.append(el("h2", "vb__main", main), el("p", "vb__sub", sub));
  head.append(glyph, text);
  const bar = el("section", "vb vb--" + tone); attr(bar, { "aria-label": "Verdict" });
  bar.append(head);
  if (extra) bar.append(extra);
  return bar;
}
function unreadNote(m) {
  if (!m.unreadable) return null;
  const b = el("p", "note note--unknown", el("span", "note__sw"), el("span", "", unreadWords(m.unreadable)));
  attr(b, { role: "note" });
  return b;
}
function figures(m, st) {
  const list = m.figures.concat([{ label: "Leaks fixed", fact: fact("status", st, "totals.fixed", "totals.unknown_reason") }]);
  const dl = el("dl", "figs");
  list.forEach((f) => dl.append(el("div", "fig", el("dt", "", f.label), el("dd", "", n(f.fact)))));
  return dl;
}

/* ---------- open leaks ---------- */
function leakList(m, setStatus) {
  const box = el("section", "leaks"); attr(box, { "aria-label": "Open leaks" });
  box.append(el("h2", "h", "Open leaks"));
  if (!m.leaks.length) { box.append(el("p", "ink2 leaks__none", judge(m).tone === "clear" ? "No leak is open." : "No open leak is recorded.")); return box; }
  const ul = el("ul", "leaks__list");
  m.leaks.forEach((l) => {
    const b = el("button", "btn btn--primary", stepLabel(l.step));
    b.type = "button"; attr(b, { "aria-label": stepLabel(l.step) + " for " + l.repository });
    b.addEventListener("click", () => setStatus(stepLabel(l.step) + ": " + l.repository + ", " + w(KIND, l.kind)));
    ul.append(el("li", "leak", el("span", "leak__tag", icon("leak", 16)),
      el("div", "leak__body", el("strong", "", l.repository), el("span", "ink2", w(KIND, l.kind) + ", open for " + ago(l.age.value))), b));
  });
  box.append(ul);
  return box;
}

/* ---------- window shell ---------- */
function goCheck() { location.search = "?screen=check-all&state=running"; }
function shell(screen, state, body, opts = {}) {
  const win = el("div", "win");
  const lights = el("div", "lights"); attr(lights, { "aria-hidden": "true" });
  lights.append(el("i", "lt-c lt-c--r"), el("i", "lt-c lt-c--y"), el("i", "lt-c lt-c--g"));
  const keep = (to) => (STATES[to].includes(state) ? state : null);
  const side = el("nav", "side"); attr(side, { "aria-label": "Spillproof" });
  const tabs = el("nav", "tabs"); attr(tabs, { "aria-label": "Sections" });
  NAV.forEach(([to, label, ic]) => {
    const a = link(label, to, keep(to), "side__a"); a.prepend(icon(ic, 16)); if (screen === to) attr(a, { "aria-current": "page" });
    side.append(a);
    const t = link(label, to, keep(to), "tabs__a"); if (screen === to) attr(t, { "aria-current": "page" });
    tabs.append(t);
  });
  const run = el("button", "btn btn--primary tb__go"); run.type = "button";
  if (opts.running) { run.disabled = true; run.append(el("span", "spin"), "Checking…"); attr(run, { "aria-label": "Checking, please wait" }); }
  else { run.append("Check all now"); run.addEventListener("click", goCheck); }
  const tb = el("header", "tb", el("h1", "tb__title", el("span", "tb__app", "Spillproof"), el("span", "tb__sep", " / "), TITLE[screen]), run);
  const status = el("footer", "statusline"); status.id = "status"; attr(status, { role: "status" });
  status.textContent = opts.status || "";
  const main = el("main", "main", tb, tabs, el("div", "content", body), status);
  win.append(lights, side, main);
  document.getElementById("app").replaceChildren(el("div", "desk", win));
  document.title = "Spillproof, " + TITLE[screen];
  return (t) => { status.textContent = t; };
}
const readLine = (a) => "Read from the engine, " + stamp(a.status.generated_at);

/* ---------- Home ---------- */
function runsLattice(m) {
  const rows = m.runs.map((r) => {
    const who = stamp(r.started);
    const fl = r.finds;
    const tr = el("tr", r.outcome === "running" ? "is-running" : "");
    tr.append(rowHead(el("span", "lt__when", who), el("span", "lt__sub", w(SCOPE, r.scope) + ", " + w(OUTCOME, r.outcome))));
    const src = r; /* the by_kind list of this run */
    kindCells(fl, r.kinds, who).forEach((c) => tr.append(c));
    tr.append(el("td", "lt__v", el("span", "lt__vl", "Checked "), n(r.checked)), el("td", "lt__v", el("span", "lt__vl", "Found "), n(fl)));
    return tr;
  });
  return lattice("Checks by kind of leak, newest first", "Check", ["Checked", "Found"], rows);
}
function reposLattice(rm, select, selected) {
  const rows = rm.items.map((r) => {
    const tr = el("tr", "rp" + (selected && selected === r.name ? " is-sel" : ""));
    const st = r.state === "leak_open" ? "leak" : r.state === "clear" ? "clear" : "unknown";
    const head = select
      ? (() => { const b = el("button", "rp__b", el("span", "lt__when", r.name), el("span", "lt__sub", w(STATE, r.state))); b.type = "button"; attr(b, { "aria-pressed": String(selected === r.name), "aria-label": "Show " + r.name + ", " + w(STATE, r.state) }); b.addEventListener("click", () => select(r.name)); return b; })()
      : [el("span", "lt__when", r.name), el("span", "lt__sub lt__sub--" + st, w(STATE, r.state))];
    tr.append(rowHead(head));
    kindCells(r.finds, r.kinds, r.name).forEach((c) => tr.append(c));
    tr.append(el("td", "lt__v", el("span", "lt__vl", "Found "), n(r.finds)));
    return tr;
  });
  return lattice("Repositories by kind of leak", "Repository", ["Found"], rows);
}
function enrich(m, a) {
  /* the by_kind of each run, as facts, read from the loaded sample */
  if (a.runs) m.runs.forEach((r, i) => { r.kinds = kinds("runs", a.runs.runs[i].finds.by_kind, "runs[" + i + "].finds.by_kind"); });
  return m;
}
function empty(title, text) { return el("div", "empty", el("h2", "", title), el("p", "ink2", text)); }

function home(a, state) {
  const flags = { running: a.src.running };
  const m = enrich(homeModel(a, flags), a), rm = reposModel(a, flags);
  const body = el("div", "page");
  let setStatus = () => {};
  const grid = el("div", "split");
  const left = el("div", "split__main");
  left.append(el("h2", "h", "Checks"), el("p", "ink2 h__sub", "Each row is a check, newest first. Each column is a kind of leak."));
  if (m.runs.length) left.append(runsLattice(m), legend(false));
  else left.append(empty("No check has run yet", "Press Check all now. Each check will appear here as a row."));
  const repos = el("section", "block"); attr(repos, { "aria-label": "Repositories" });
  repos.append(el("h2", "h", "Repositories"), el("p", "ink2 h__sub", "Each row is a repository, read at its last check."));
  if (rm.items.length) repos.append(reposLattice(rm), legend(false));
  else repos.append(empty("No repository is known yet", "Repositories appear after the first check."));
  left.append(repos);
  const leaks = leakList(m, (t) => setStatus(t));
  grid.append(el("div", "split__side", leaks), left);
  body.append(verdictBar(m, figures(m, a.status)), unreadNote(m) || "", grid);
  setStatus = shell("home", state, body, { running: a.src.running, status: readLine(a) });
}

/* ---------- Repositories ---------- */
function repositories(a, state) {
  const flags = { running: a.src.running };
  const m = enrich(homeModel({ ...a, runs: null }, flags), a), rm = reposModel(a, flags);
  const SORTS = { name: "Name", state: "State", found: "Found", last: "Last check" };
  const ui = { sort: "state", sel: null };
  const body = el("div", "page");
  let setStatus = () => {};
  const bar = verdictBar(m, rm.byState.length ? el("ul", "chips", rm.byState.map((s) => el("li", "chip" + (s.state === "leak_open" ? " chip--leak" : ""), w(STATE, s.state) + " ", n(s.count)))) : null);
  const dyn = el("div", "split split--repos");
  const order = { leak_open: 0, unreadable: 1, not_checked: 2, clear: 3 };
  function draw() {
    const items = rm.items.slice().sort((x, y) => {
      if (ui.sort === "name") return x.name.localeCompare(y.name);
      if (ui.sort === "found") { const xv = x.finds.value, yv = y.finds.value; if (xv == null || yv == null) return cmp(xv == null, yv == null) || x.name.localeCompare(y.name); return cmp(yv, xv) || x.name.localeCompare(y.name); }
      if (ui.sort === "last") { const xv = x.last.value || "", yv = y.last.value || ""; return cmp(yv, xv) || x.name.localeCompare(y.name); }
      return cmp(order[x.state], order[y.state]) || x.name.localeCompare(y.name);
    });
    if (!ui.sel && items.length) ui.sel = items[0].name;
    const cur = items.find((i) => i.name === ui.sel);
    const list = el("div", "split__main");
    if (!items.length) list.append(empty("No check has run yet", "No repository is listed. Press Check all now."));
    else {
      const sorts = el("div", "seg"); attr(sorts, { role: "group", "aria-label": "Sort repositories by" });
      Object.entries(SORTS).forEach(([k, label]) => { const b = el("button", "seg__b", label); b.type = "button"; attr(b, { "aria-pressed": String(ui.sort === k) }); b.addEventListener("click", () => { ui.sort = k; draw(); }); sorts.append(b); });
      list.append(el("div", "sortbar", el("span", "ink2", "Sort by"), sorts), reposLattice({ items }, (name) => { ui.sel = name; draw(); }, ui.sel), legend(false));
    }
    const detail = el("aside", "detail"); attr(detail, { "aria-label": "Repository detail" });
    if (cur) {
      const tone = cur.state === "leak_open" ? "leak" : cur.state === "clear" ? "clear" : "unknown";
      detail.append(el("h2", "detail__name", cur.name),
        el("p", "detail__state", el("span", "mark mark--" + tone, icon(tone === "leak" ? "leak" : tone === "clear" ? "check" : "unknown")), el("strong", "", w(STATE, cur.state))));
      const dl = el("dl", "kv");
      dl.append(el("dt", "", "Last check"), el("dd", "", cur.last.value ? stamp(cur.last.value) : el("span", "", n(cur.last), " ", reasonText({ reason: cur.lastReason }))),
        el("dt", "", "Found"), el("dd", "", n(cur.finds), cur.finds.value == null ? [" ", reasonText(cur.finds)] : ""));
      detail.append(dl);
      if (cur.kinds.length) detail.append(el("ul", "chips", cur.kinds.map((k) => el("li", "chip chip--leak", w(KIND, k.kind) + " ", n(k.count)))));
      if (cur.state === "unreadable") detail.append(el("p", "note note--unknown", el("span", "note__sw"), el("span", "", "Not read, so not known to be clear.")));
      if (cur.step) { const b = el("button", "btn btn--primary", stepLabel(cur.step)); b.type = "button"; b.addEventListener("click", () => setStatus(stepLabel(cur.step) + ": " + cur.name)); detail.append(el("div", "detail__act", b)); }
    } else detail.append(el("h2", "detail__name", "Repository"), el("p", "ink2", "Nothing to show until a check has run."));
    dyn.replaceChildren(list, detail);
  }
  draw();
  body.append(bar, unreadNote(m) || "", dyn);
  setStatus = shell("repositories", state, body, { running: a.src.running, status: readLine(a) });
}

/* ---------- Rules ---------- */
function rules(a, state) {
  const m = rulesModel(a);
  const body = el("div", "page page--rules");
  const pl = m.list, s = pl.state;
  const privWords = s === "in_use" ? "Your private list is in use, so private words are looked for." : s === "not_in_use" ? "No private list is in use, so the private word check does not run." : "Not known whether a private list is in use" + (pl.unknown_reason ? ". " + w(REASON, pl.unknown_reason) : "") + ".";
  const card = el("section", "card priv priv--" + (s === "in_use" ? "on" : s === "not_in_use" ? "off" : "unk")); attr(card, { "aria-label": "Private list" });
  card.append(el("h2", "h", "Private list"), el("p", "priv__state", el("span", "cell cell--sm cell--" + (s === "in_use" ? "clear" : s === "not_in_use" ? "none" : "unknown"), s === "in_use" ? icon("check", 14) : ""), el("strong", "", PRIVATE[s] || w(PRIVATE, s))), el("p", "ink2", privWords));
  const ids = m.checks.map((c) => c.id);
  const cov = el("section", "card"); attr(cov, { "aria-label": "Which kinds are looked for" });
  cov.append(el("h2", "h", "Kinds looked for"));
  const row = el("ul", "cov");
  KCOLS.forEach((k) => {
    const on = ids.includes(k);
    row.append(el("li", "cov__i", cell(on ? "clear" : "none", w(KIND, k) + (on ? ": looked for" : ": not looked for"), on ? icon("check", 16) : ""), el("span", "cov__l", SHORT[k]), el("span", "cov__s", on ? "Looked for" : "Not looked for")));
  });
  cov.append(row, legendRules());
  const list = el("section", "card"); attr(list, { "aria-label": "Checks" });
  list.append(el("h2", "h", "Checks"));
  const ul = el("ul", "checks");
  m.checks.forEach((c) => ul.append(el("li", "checks__i", el("span", "cell cell--sm cell--clear", icon("check", 14)), el("div", "", el("strong", "", w(KIND, c.id)), el("p", "ink2", c.text)))));
  list.append(ul);
  body.append(el("div", "rules", el("div", "rules__main", list), el("div", "rules__side", card, cov)));
  shell("rules", state, body, { status: "Read from the engine, " + stamp(a.rules.generated_at) });
}
function legendRules() {
  const l = el("ul", "legend");
  [["clear", icon("check", 14), "Looked for"], ["none", "", "Not looked for"]].forEach(([t, g, text]) => l.append(el("li", "legend__k", el("span", "cell cell--" + t + " cell--sm", g), text)));
  return l;
}

/* ---------- Menu bar ---------- */
function menuBar(a, state) {
  const flags = { running: a.src.running };
  const m = homeModel({ ...a, runs: null }, flags);
  const v = judge(m);
  const run = a.src.running;
  const desk = el("div", "desk desk--menu");
  const extra = el("span", "extra extra--sel" + (v.tone === "leak" ? " extra--leak" : ""));
  const label = v.tone === "leak" ? "Spillproof, a leak is open" : v.tone === "running" ? "Spillproof, checking now" : v.tone === "clear" ? "Spillproof, nothing leaks" : v.unread ? "Spillproof, one repository not read, not known to be clear" : "Spillproof, no check has run yet";
  attr(extra, { role: "img", "aria-label": label });
  if (v.tone === "running") extra.append(el("span", "spin"));
  else extra.append(icon(v.tone === "leak" ? "leak" : v.tone === "clear" ? "check" : "unknown", 16));
  if (v.tone === "leak") extra.append(n(m.figures[3].fact));
  else if (v.tone === "unknown") extra.append(el("span", "unk"));
  const bar = el("div", "menubar", el("span", "menubar__app", "Spillproof"), extra, el("span", "menubar__clock", "Menu bar"));
  const pop = el("section", "pop pop--lt"); attr(pop, { "aria-label": "Spillproof menu" });
  const head = el("div", "pop__head");
  const g = v.tone === "running" ? el("span", "spin spin--lg") : el("span", "mark mark--" + v.tone, icon(v.tone === "leak" ? "leak" : v.tone === "clear" ? "check" : "unknown"));
  const t = el("div", "");
  if (v.tone === "leak") t.append(el("strong", "", n(v.count), v.count.value === 1 ? " secret leaks now" : " secrets leak now"));
  else if (v.tone === "running") t.append(el("strong", "", "Checking now"), el("p", "ink2", "A full check is running."));
  else if (v.tone === "clear") t.append(el("strong", "", "Nothing leaks"), el("p", "ink2", "Clear at the last check."));
  else if (v.unread) t.append(el("strong", "", "Not known to be clear"), el("p", "ink2", unreadWords(m.unreadable)));
  else t.append(el("strong", "", "No check has run yet"), el("p", "ink2", "Run a check to see where things stand."));
  head.append(g, t);
  pop.append(head);
  if (m.leaks.length) {
    const ul = el("ul", "pop__leaks");
    m.leaks.forEach((l) => ul.append(el("li", "pop__leak", el("span", "", el("strong", "", l.repository), " ", w(KIND, l.kind)), el("span", "ink2", stepLabel(l.step)))));
    pop.append(ul);
  }
  pop.append(el("hr"));
  const go = el("button", "pop__item pop__btn"); go.type = "button";
  if (run) { go.disabled = true; go.append(el("span", "", el("span", "spin"), " Checking…")); }
  else { go.append("Check all now"); go.addEventListener("click", goCheck); }
  const open = link("Open Spillproof", "home", null, "pop__item pop__btn");
  pop.append(go, open);
  desk.append(bar, pop);
  document.getElementById("app").replaceChildren(desk);
  document.title = "Spillproof, menu bar";
}

/* ---------- Check all now ---------- */
async function readError() {
  const bases = [new URL("../../../../contract/samples/", import.meta.url), new URL("../../contract/samples/", import.meta.url)];
  for (const b of bases) {
    try { const x = new XMLHttpRequest(); x.open("GET", new URL("error/engine_unavailable.json", b), false); x.send(); if (x.status === 200) return JSON.parse(x.responseText).error; } catch (e) { /* next */ }
  }
  return null;
}
function resultsLattice(c, a) {
  const rows = c.results.map((r, i) => {
    const list = kinds("report", a.report.results[i].finds.by_kind, "results[" + i + "].finds.by_kind");
    const tone = r.state === "leak_open" ? "leak" : r.state === "clear" ? "clear" : "unknown";
    const tr = el("tr", "");
    tr.append(rowHead(el("span", "lt__when", r.repository), el("span", "lt__sub lt__sub--" + tone, w(STATE, r.state))));
    kindCells(r.finds, list, r.repository).forEach((x) => tr.append(x));
    tr.append(el("td", "lt__v", el("span", "lt__vl", "Found "), n(r.finds)));
    return tr;
  });
  return lattice("This check, repositories by kind of leak", "Repository", ["Found"], rows);
}
function checkAll(a, state, err) {
  const c = checkModel(a, {});
  const first = a.src.first, running = c.running;
  const body = el("div", "page page--check");
  const panel = el("section", "card ck"); attr(panel, { "aria-label": "Check all now" });
  const go = (text, cls) => { const b = el("button", "btn " + cls, text); b.type = "button"; b.addEventListener("click", goCheck); return b; };
  const prog = () => { const p = el("progress", "prog"); attr(p, { value: String(c.checked.value), max: String(c.total.value), "aria-label": "Repositories read" }); return p; };
  if (first) {
    panel.append(el("h2", "ck__h", "No check has run yet"), el("p", "ink2", "Check all now reads every repository for leaked private things and fills the lattice on Home."), go("Check all now", "btn--primary ck__btn"));
  } else if (running) {
    panel.append(el("h2", "ck__h", el("span", "spin spin--lg"), " Checking…"), el("p", "ink2", n(c.checked), " of ", n(c.total), " repositories read"), c.total.value != null && c.checked.value != null ? prog() : "",
      el("p", "ink2", a.action && a.action.result === "already_running" ? "A check was already running. This is the same check." : "The check has started. Results fill in when it finishes."),
      (() => { const b = el("button", "btn btn--primary ck__btn"); b.disabled = true; b.append(el("span", "spin"), "Checking…"); return b; })());
  } else if (c.state === "failed") {
    panel.append(el("h2", "ck__h ck__h--bad", "The check did not finish"),
      el("p", "", err ? err.sentence : "The check engine does not answer."), el("p", "ink2", err ? err.next_step : ""),
      el("p", "ink2", n(c.checked), " of ", n(c.total), " repositories were read before it stopped. The others are not known."),
      go("Try again", "btn--primary ck__btn"));
  } else {
    const un = c.unreadable.value;
    const found = c.finds.value;
    const unread = un != null && un !== 0 ? { count: c.unreadable } : null;
    const tone = found ? "leak" : unread ? "unknown" : "clear";
    const head = el("h2", "ck__h ck__h--" + tone, found ? [n(c.finds), found === 1 ? " secret found" : " secrets found"] : unread ? "Finished, not known to be clear" : "Finished, nothing leaks");
    panel.append(head);
    panel.append(el("p", "ink2", n(c.checked), " of ", n(c.total), " repositories read"));
    if (unread) panel.append(el("p", "note note--unknown", el("span", "note__sw"), el("span", "", unreadWords(unread))));
    panel.append(el("div", "ck__acts", go("Check all now", "ck__btn"), found ? link("See open leaks", "home", null, "btn btn--primary") : ""));
  }
  body.append(panel);
  if (!first && c.results.length) {
    body.append(el("section", "block", el("h2", "h", "This check"), el("p", "ink2 h__sub", "Each row is a repository. Each column is a kind of leak."), resultsLattice(c, a), legend(false)));
  } else if (!first && !running) body.append(el("p", "ink2", "No repository was read."));
  shell("check-all", state, body, { running, status: running ? "Checking, results appear when it finishes" : first ? "No check has run yet" : "Read from the engine, " + stamp(a.report.generated_at) });
}

export async function boot({ screen }) {
  const { state } = params();
  const root = document.getElementById("app");
  const a = await load(screen, state);
  appearance(a.src.appearance);
  try {
    if (!a.status && !a.rules && !a.report) return failed(root);
    if (screen === "repositories") repositories(a, state);
    else if (screen === "rules") rules(a, state);
    else if (screen === "menu-bar") menuBar(a, state);
    else if (screen === "check-all") checkAll(a, state, a.report && a.report.state === "failed" ? await readError() : null);
    else home(a, state);
  } catch (e) { root.append(el("div", "banner", "This screen could not be drawn.")); console.error(e); }
}
