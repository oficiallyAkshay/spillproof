/* Dispatch: the actionability direction. A triage queue in a mail-style window.
   Every number is a contract Fact shown with n(); nothing is added, counted or rounded here. */
import { el, n, icon, attr, load, params, appearance, failed, reasonText } from "../kit/dom.mjs";
import { homeModel, reposModel, rulesModel, checkModel, fact } from "../kit/model.mjs";
import { w, KIND, STEP, OUTCOME, REASON, ago, stamp, mark } from "../kit/parts.mjs";

/* ---------- words ---------- */
const GROUPS = [
  { id: "leak", title: "Open leaks", empty: "" },
  { id: "unread", title: "Not read, so not known to be clear" },
  { id: "unchecked", title: "Not yet checked" },
  { id: "clear", title: "Clear" },
];
const RESULT = { clear: "Clear", leak_open: "Leak open", unreadable: "Not read, not known to be clear", not_checked: "Not checked yet" };
const WHY = {
  remove_from_tree: "The file is still in the latest version of the repository, so anyone can open it. Removing it stops the leak from now on.",
  rewrite_history: "The files are clean now, but older commits still hold the private thing. Rewriting the history removes it from every copy.",
  rotate_secret: "Anyone who has seen this secret can still use it. A new secret makes the old one worthless.",
  rerun_check: "This repository has no answer yet. A check tells you whether it leaks.",
  grant_read_access: "Spillproof cannot open this repository, so it cannot say it is clear. Allow reading and it will be checked next time.",
};
const WHY_CLEAR = "Nothing private was found at the last check. Check again after you push.";

/* ---------- small helpers ---------- */
const href = (screen, state) => "?screen=" + screen + (state ? "&state=" + state : "");
function anchor(text, to, cls = "btn", ...kids) { const a = el("a", cls, ...kids, text); a.href = to; return a; }
const spin = () => attr(el("span", "spin"), { "aria-hidden": "true" });
function runChip() { return el("span", "chip chip--run", spin(), "Being read"); }

async function getJson(path) {
  for (const b of [new URL("../../../../contract/samples/", import.meta.url), new URL("../../contract/samples/", import.meta.url)]) {
    try { const x = new XMLHttpRequest(); x.open("GET", new URL(path, b), false); x.send(); if (x.status === 200) return JSON.parse(x.responseText); } catch (e) { /* next */ }
  }
  return null;
}

/* ---------- the queue: one grammar for Home, Repositories and Check all now ---------- */
function itemsFrom(a, flags) {
  const hm = homeModel({ ...a, runs: null }, flags);
  const rm = a.repositories ? reposModel(a, flags) : null;
  const items = [];
  hm.leaks.forEach((l, i) => items.push({ id: "leak-" + i, group: "leak", name: l.repository, kind: l.kind, age: l.age, step: l.step, last: null, finds: null, kinds: [] }));
  const leaking = new Set(hm.leaks.map((l) => l.repository));
  if (rm) rm.items.forEach((r, i) => {
    const base = { id: "repo-" + i, name: r.name, last: r.last, lastReason: r.lastReason, finds: r.finds, kinds: r.kinds, step: r.step };
    if (r.state === "leak_open") {
      const mine = items.filter((x) => x.group === "leak" && x.name === r.name);
      if (mine.length) mine.forEach((x) => Object.assign(x, { last: r.last, lastReason: r.lastReason, finds: r.finds, kinds: r.kinds }));
      else items.push({ ...base, group: "leak" });
    } else items.push({ ...base, group: r.state === "unreadable" ? "unread" : r.state === "not_checked" ? "unchecked" : "clear" });
  });
  items.sort((x, y) => GROUPS.findIndex((g) => g.id === x.group) - GROUPS.findIndex((g) => g.id === y.group));
  void leaking;
  return { hm, rm, items };
}

function headline(hm, items, running) {
  const unsure = items.some((x) => x.group === "unread" || x.group === "unchecked");
  if (running) return { tone: "running", head: "Checking now", sub: "A full check is running. Rows being read are marked." };
  if (hm.verdict.tone === "leak") return { tone: "leak", head: [n(hm.verdict.count, "big"), hm.verdict.count.value === 1 ? " open leak" : " open leaks"], sub: "Start with the first one in the queue." };
  if (hm.verdict.tone === "unknown") return { tone: "unknown", head: hm.verdict.reason ? w(REASON, hm.verdict.reason) : hm.verdict.words === "Nothing checked yet" ? "No check has run yet" : hm.verdict.words, sub: "Nothing is known yet, so nothing is called clear.", nocheck: true };
  if (unsure) return { tone: "unknown", head: "Not known to be clear", sub: "A repository was not read or not checked. Nothing here is called clear until it is." };
  return { tone: "clear", head: "Nothing needs you", sub: "No leaks, and every repository was read." };
}

function checkNowButton(running, to = href("check-all", "running")) {
  if (running) { const b = el("button", "btn btn--primary btn--busy", spin(), "Checking…"); b.disabled = true; b.setAttribute("aria-label", "Checking, a full check is running"); return b; }
  return anchor("Check all now", to, "btn btn--primary", icon("run", 14));
}

function why(item) {
  if (item.group === "clear") return WHY_CLEAR;
  return WHY[item.step] || WHY.rerun_check;
}

function detail(item, ctx) {
  const box = el("article", "det"); attr(box, { "aria-label": "Detail of " + item.name });
  const tone = item.group === "leak" ? "leak" : item.group === "clear" ? "clear" : "unknown";
  box.append(el("div", "det__top", mark(tone, tone === "leak" ? "Leak open" : tone === "clear" ? "Clear" : "Not known to be clear"), el("div", "", el("h2", "det__name", item.name), el("p", "ink2", item.group === "leak" ? "Open leak" : item.group === "unread" ? "Not read, so not known to be clear" : item.group === "unchecked" ? "Not checked yet" : "Clear at the last check"))));
  const rows = el("dl", "facts");
  const add = (k, v) => rows.append(el("dt", "", k), el("dd", "", v));
  if (item.kind) add("Found", w(KIND, item.kind));
  if (!item.kind && item.kinds && item.kinds.length) add("Found", item.kinds.map((k) => el("span", "chip", w(KIND, k.kind) + " ", n(k.count))));
  if (item.age) add("Open for", item.age.value == null ? [n(item.age), " ", reasonText(item.age)] : ago(item.age.value));
  if (item.last) add("Last check", item.last.value ? stamp(item.last.value) : [n(item.last), " ", w(REASON, item.lastReason || item.last.reason)]);
  if (item.finds && item.group !== "leak") add("Finds", item.finds.value == null ? [n(item.finds), " ", reasonText(item.finds)] : n(item.finds));
  if (item.finds && item.group === "leak" && item.finds.value != null) add("Finds", n(item.finds));
  box.append(rows);
  const stepWord = item.group === "clear" ? w(STEP, "rerun_check") : w(STEP, item.step || "rerun_check");
  const go = item.group === "leak" || item.group === "unread" || item.group === "unchecked" || item.group === "clear";
  if (go) {
    const same = !item.step || item.step === "rerun_check" || item.group === "clear";
    const btn = same ? anchor(stepWord, href("check-all", "running"), item.group === "clear" ? "btn" : "btn btn--primary") : el("button", "btn btn--primary", stepWord);
    if (btn.tagName === "BUTTON") btn.type = "button";
    box.append(el("div", "det__act", ctx && ctx.running && same ? checkNowButton(true) : btn));
  }
  box.append(el("h3", "det__why-h", "Why"), el("p", "det__why", why(item)));
  return box;
}

function row(item, ctx) {
  const tone = item.group === "leak" ? "leak" : item.group === "clear" ? "clear" : "unknown";
  const meta = el("span", "row__meta");
  if (item.group === "leak") meta.append(el("span", "row__kind", item.kind ? w(KIND, item.kind) : item.kinds.length ? item.kinds.map((k) => w(KIND, k.kind)).join(", ") : "Leak open"), ...(item.age ? [" · open for ", item.age.value == null ? n(item.age) : ago(item.age.value)] : []));
  else if (item.group === "unread") meta.append("Not read, so not known to be clear");
  else if (item.group === "unchecked") meta.append("Not checked yet");
  else meta.append(item.last && item.last.value ? "Clear at " + stamp(item.last.value) : "Clear");
  const stepText = item.group === "clear" ? null : w(STEP, item.step || "rerun_check");
  const b = el("button", "row row--" + item.group, mark(tone, tone === "leak" ? "Leak open" : tone === "clear" ? "Clear" : "Not known to be clear"),
    el("span", "row__text", el("span", "row__name", item.name), meta),
    ctx.running ? runChip() : stepText ? el("span", "row__step", stepText) : "");
  b.type = "button"; b.dataset.id = item.id;
  return b;
}

/* a queue column with groups; selection fills the detail pane and, at narrow width, the slot under the row */
function queue(items, counts, ctx, opts = {}) {
  const root = el("div", "queue");
  const slots = new Map(), btns = new Map();
  const pane = el("aside", "pane"); attr(pane, { "aria-label": "Detail" });
  const select = (item) => {
    btns.forEach((b, id) => { b.classList.toggle("is-sel", id === item.id); b.setAttribute("aria-current", id === item.id ? "true" : "false"); });
    slots.forEach((s) => s.replaceChildren());
    const s = slots.get(item.id); if (s) s.append(detail(item, ctx));
    pane.replaceChildren(detail(item, ctx));
  };
  for (const g of GROUPS) {
    const list = items.filter((x) => x.group === g.id); if (!list.length) continue;
    const count = counts[g.id];
    const head = el("h2", "grp__h", el("span", "", g.title), count && count.value != null ? n(count, "grp__n") : "");
    const ul = el("ul", "grp__list");
    for (const it of list) {
      const li = el("li", "grp__item"), b = row(it, ctx), slot = el("div", "inline");
      b.addEventListener("click", () => select(it));
      btns.set(it.id, b); slots.set(it.id, slot); li.append(b, slot); ul.append(li);
    }
    if (g.id === "clear") {
      const d = el("details", "grp grp--clear"); if (opts.openClear) d.open = true;
      const sm = el("summary", "grp__sum", el("span", "", g.title), count && count.value != null ? n(count, "grp__n") : "");
      d.append(sm, ul); root.append(d);
    } else root.append(el("section", "grp grp--" + g.id, head, ul));
  }
  return { root, pane, select };
}

function countsOf(hm, rm) {
  const by = (s) => (rm ? (rm.byState.find((x) => x.state === s) || {}).count : null);
  return { leak: hm.figures[3].fact, unread: by("unreadable"), unchecked: by("not_checked"), clear: by("clear") };
}

/* ---------- window shell ---------- */
const NAV = [["home", "Home", "home"], ["repositories", "Repositories", "repos"], ["rules", "Rules", "rules"], ["check-all", "Check all now", "run"]];

function shell({ screen, state, title, sub, running, badges = {}, list, pane, status, action }) {
  const desk = el("div", "desk");
  const win = el("div", "win");
  const bar = el("header", "bar",
    attr(el("div", "lights", el("i", "lt lt--r"), el("i", "lt lt--y"), el("i", "lt lt--g")), { "aria-hidden": "true" }),
    el("div", "bar__title", el("h1", "", title), sub ? el("span", "bar__sub", sub) : ""),
    el("div", "bar__act", action === undefined ? checkNowButton(running) : action));
  const nav = el("nav", "side"); attr(nav, { "aria-label": "Spillproof" });
  nav.append(el("p", "side__h", "Spillproof"));
  const tabs = el("nav", "tabs"); attr(tabs, { "aria-label": "Spillproof sections" });
  for (const [id, label, ic] of NAV) {
    const here = id === screen;
    const to = href(id, id === "check-all" ? (running ? "running" : "before-first") : state && !["running", "done", "failed", "before-first"].includes(state) ? state : "");
    const a = anchor("", to, "side__a" + (here ? " is-here" : ""), icon(ic, 16), el("span", "side__l", label), badges[id] || "");
    if (here) a.setAttribute("aria-current", "page");
    nav.append(a);
    const t = anchor(label, to, "tab" + (here ? " is-here" : "")); if (here) t.setAttribute("aria-current", "page"); tabs.append(t);
  }
  const main = el("main", "col", list);
  win.append(bar, el("div", "win__body", nav, main, pane || el("aside", "pane")), tabs, el("footer", "statusline", status));
  desk.append(win);
  return desk;
}
const badge = (f) => (f && f.value != null && f.value !== 0 ? n(f, "badge") : "");

function statusLine(a, running, extra) {
  const g = a.status ? a.status.generated_at : a.report ? a.report.generated_at : null;
  return [running ? "A full check is running. " : "", extra || "", g ? "Updated " + stamp(g) : ""];
}

function headBlock(h, running, tail) {
  const box = el("section", "head head--" + h.tone);
  box.append(el("div", "head__t", mark(h.tone, typeof h.head === "string" ? h.head : "Open leaks"), el("div", "", el("p", "head__h", h.head), el("p", "ink2", h.sub))));
  if (tail) box.append(tail);
  return box;
}

function stripOf(a, hm) {
  const fixed = fact("status", a.status, "totals.fixed", "totals.unknown_reason");
  const box = el("section", "strip"); attr(box, { "aria-label": "Checks" });
  box.append(el("h2", "strip__h", "Checks"));
  const dl = el("dl", "strip__f");
  const figs = hm.figures.concat([{ label: "Leaks fixed", fact: fixed }]);
  for (const f of figs) dl.append(el("div", "strip__i", el("dt", "", f.label), el("dd", "", n(f.fact), f.fact.value == null ? el("span", "strip__why", reasonText(f.fact)) : "")));
  box.append(dl);
  const runs = a.runs ? homeModel(a, {}).runs.slice().sort((x, y) => Date.parse(y.started) - Date.parse(x.started)).slice(0, 5) : [];
  if (runs.length) {
    const ul = el("ul", "strip__runs"); attr(ul, { "aria-label": "Latest checks" });
    for (const r of runs) ul.append(el("li", "strip__r strip__r--" + r.outcome, el("span", "", new Date(r.started).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })), el("span", "strip__o", w(OUTCOME, r.outcome)), el("span", "", n(r.checked), " repositories"), r.finds.value == null ? "" : el("span", "", n(r.finds), r.finds.value === 1 ? " find" : " finds")));
    box.append(ul);
  } else box.append(el("p", "ink2", "No check has run yet."));
  return box;
}

function noCheckCard(running) {
  return el("section", "nocheck", el("h2", "", "No check has run yet"), el("p", "ink2", "Nothing is known about your repositories, so nothing is called clear. Run a check to find out."), el("div", "det__act", checkNowButton(running)));
}

/* ---------- screens ---------- */
function queueScreen(screen, a, state, root) {
  const running = !!a.src.running;
  const { hm, rm, items } = itemsFrom(a, { running });
  const h = headline(hm, items, running);
  const counts = countsOf(hm, rm);
  const q = queue(items, counts, { running }, { openClear: screen === "repositories" });
  const list = el("div", "list");
  const isHome = screen === "home";
  if (isHome) list.append(headBlock(h));
  else list.append(el("section", "head head--" + h.tone, el("div", "head__t", mark(h.tone, "Repositories"), el("div", "", el("p", "head__h", rm && rm.total.value != null ? [n(rm.total), rm.total.value === 1 ? " repository" : " repositories"] : "Repositories"), el("p", "ink2", h.tone === "leak" ? [n(hm.verdict.count), hm.verdict.count.value === 1 ? " open leak, grouped first" : " open leaks, grouped first"] : h.head === "Nothing needs you" ? "All clear at the last check." : h.tone === "running" ? h.sub : h.head + ".")))));
  if (h.nocheck) list.append(noCheckCard(running));
  list.append(q.root);
  if (!items.length && !h.nocheck) list.append(el("p", "empty", h.tone === "clear" ? "Nothing needs you." : "No repositories are listed."));
  if (!items.length && h.nocheck) { /* the card above already says it */ }
  if (isHome) list.append(stripOf(a, hm));
  const first = items[0];
  if (first && !h.nocheck) q.select(first);
  else q.pane.append(h.nocheck ? noCheckCard(running) : el("div", "pane__none", el("p", "ink2", h.tone === "clear" ? "Nothing needs you. When something does, its next step shows here." : "Select a row to see its next step.")));
  const side = { home: badge(hm.figures[3].fact), repositories: badge(rm ? rm.total : null) };
  root.append(shell({ screen, state, title: isHome ? "Home" : "Repositories", sub: isHome ? "Queue" : "By state", running, badges: side, list, pane: q.pane, status: statusLine(a, running) }));
}

function home(a, state, root) { queueScreen("home", a, state, root); }
function repositories(a, state, root) { queueScreen("repositories", a, state, root); }

function rules(a, state, root) {
  const m = rulesModel(a);
  const L = m.list;
  const words = L.state === "in_use" ? "In use" : L.state === "not_in_use" ? "Not in use" : "Not known";
  const list = el("div", "list", el("section", "head head--unknown", el("div", "head__t", mark("clear", "Checks"), el("div", "", el("p", "head__h", "What a check looks for"), el("p", "ink2", "Every check below runs on every repository.")))));
  const ul = el("ul", "grp__list rules");
  for (const c of m.checks) ul.append(el("li", "rule", icon("check", 16), el("span", "rule__t", c.text)));
  list.append(el("section", "grp", el("h2", "grp__h", el("span", "", "Checks")), ul));
  const card = () => el("article", "det", el("div", "det__top", mark(L.state === "in_use" ? "clear" : "unknown", words), el("div", "", el("h2", "det__name", "Private list"), el("p", "ink2", words))),
    el("p", "det__why", L.state === "in_use" ? "Your own list of private names is read, and every check also looks for those." : L.state === "not_in_use" ? "No private list is set, so only the checks listed run. Names of your private things are not looked for." : "Spillproof cannot tell whether a private list is in use" + (L.unknown_reason ? ": " + w(REASON, L.unknown_reason).toLowerCase() : "") + "."));
  list.append(el("div", "only-narrow", card()));
  const pane = el("aside", "pane", card());
  root.append(shell({ screen: "rules", state, title: "Rules", sub: "What is checked", running: false, list, pane, status: ["Private list: " + words + ". ", "Updated " + stamp(a.rules.generated_at)] }));
}

function menuBar(a, state, root) {
  const running = !!a.src.running;
  const { hm, items } = itemsFrom(a, { running });
  const h = headline(hm, items, running);
  const todo = items.filter((x) => x.group !== "clear");
  const desk = el("div", "desk desk--bare");
  const lbl = h.tone === "leak" ? "Spillproof, open leaks" : h.tone === "running" ? "Spillproof, checking now" : h.tone === "clear" ? "Spillproof, nothing needs you" : "Spillproof, not known to be clear";
  const item = el("span", "extra extra--sel extra--" + h.tone, icon(h.tone === "leak" ? "leak" : h.tone === "clear" ? "check" : h.tone === "running" ? "run" : "unknown", 16),
    h.tone === "leak" ? n(hm.verdict.count) : h.tone === "unknown" ? el("span", "unk unk--item", el("span", "sr", h.head)) : "");
  attr(item, { role: "img", "aria-label": lbl });
  desk.append(el("div", "menubar", el("span", "menubar__l", "Spillproof"), item));
  const pop = el("div", "pop pop--dispatch"); attr(pop, { role: "menu", "aria-label": "Spillproof" });
  pop.append(el("div", "pop__head pop__head--" + h.tone, mark(h.tone, lbl), el("div", "", el("p", "pop__h", h.head), el("p", "ink2", h.sub))));
  if (todo.length) {
    const ul = el("ul", "pop__list");
    for (const it of todo.slice(0, 4)) ul.append(el("li", "pop__row pop__row--" + it.group, el("span", "pop__name", it.name), el("span", "pop__step", it.group === "leak" ? (it.kind ? w(KIND, it.kind) + ": " : "") + w(STEP, it.step || "rerun_check") : it.group === "unread" ? "Not read: " + w(STEP, "grant_read_access") : "Not checked: " + w(STEP, it.step || "rerun_check"))));
    pop.append(ul);
  } else if (h.nocheck) pop.append(el("p", "pop__note", "No check has run yet."));
  pop.append(el("hr"));
  const c = running ? el("span", "pop__item pop__item--busy", spin(), "Checking…") : anchor("Check all now", href("check-all", "running"), "pop__item pop__item--go");
  if (running) attr(c, { "aria-disabled": "true", role: "menuitem" }); else c.setAttribute("role", "menuitem");
  const o = anchor("Open Spillproof", href("home", state && !["light", "dark"].includes(state) ? state : ""), "pop__item"); o.setAttribute("role", "menuitem");
  pop.append(c, o);
  desk.append(pop);
  root.append(desk);
}

function checkAll(a, state, root) {
  const m = checkModel(a, {});
  const act = a.action ? a.action.result : null;
  const running = m.running || act === "already_running";
  const first = !!a.src.first;
  const { hm } = itemsFrom({ ...a, repositories: null }, {});
  const steps = new Map(hm.leaks.map((l) => [l.repository, l]));
  const stepFor = (name) => (steps.get(name) || {});
  const items = m.results.map((r, i) => {
    const group = r.state === "leak_open" ? "leak" : r.state === "unreadable" ? "unread" : r.state === "not_checked" ? "unchecked" : "clear";
    const lk = stepFor(r.repository);
    return { id: "res-" + i, name: r.repository, group, finds: r.finds, kind: lk.kind, age: lk.age, kinds: [], step: group === "leak" ? lk.step || "rerun_check" : group === "unread" ? "grant_read_access" : group === "unchecked" ? "rerun_check" : null, last: null };
  });
  const failedRun = m.state === "failed";
  const unread = m.unreadable.value != null && m.unreadable.value !== 0;
  let tone, head, sub;
  if (running) { tone = "running"; head = act === "already_running" ? "A check is already running" : "Checking all repositories"; sub = [n(m.checked), " of ", n(m.total), " repositories read"]; }
  else if (first) { tone = "unknown"; head = "No check has run yet"; sub = "Nothing is known yet, so nothing is called clear."; }
  else if (failedRun) { tone = "leak"; head = "The check did not finish"; sub = "Repositories not reached are not known to be clear."; }
  else if (unread) { tone = "unknown"; head = "Finished, but not every repository was read"; sub = [n(m.unreadable), " not read, so not known to be clear."]; }
  else if (m.finds.value === 0 || m.finds.value == null) { tone = m.finds.value === 0 ? "clear" : "unknown"; head = m.finds.value === 0 ? "Finished, nothing leaks" : "Finished, finds not known"; sub = ["Read ", n(m.checked), " of ", n(m.total), " repositories."]; }
  else { tone = "leak"; head = [n(m.finds), m.finds.value === 1 ? " leak found" : " leaks found"]; sub = ["Read ", n(m.checked), " of ", n(m.total), " repositories."]; }
  const card = el("section", "head head--" + tone + (failedRun ? " head--failed" : ""));
  card.append(el("div", "head__t", tone === "running" ? el("span", "mark mark--running", spin()) : mark(tone, typeof head === "string" ? head : "Leaks found"), el("div", "", el("h2", "head__h", head), el("p", "ink2", sub))));
  if (running) card.append(attr(el("div", "indet"), { role: "progressbar", "aria-label": "Check in progress" }));
  if (failedRun) {
    const err = a.error || {};
    card.append(el("div", "err", el("p", "err__s", err.sentence || "The check engine does not answer."), el("p", "ink2", err.next_step || "Try again in a minute."), el("div", "det__act", anchor("Try again", href("check-all", "running"), "btn btn--primary"))));
  }
  if (first) card.append(el("div", "det__act", checkNowButton(false)));
  if (!running && !first && !failedRun) card.append(el("div", "det__act", anchor("Check again", href("check-all", "running"), "btn")));
  const list = el("div", "list", card);
  const ctx = { running: false };
  const q = { sel: null };
  const pane = el("aside", "pane"); attr(pane, { "aria-label": "Detail" });
  const ol = el("ol", "progress"); attr(ol, { "aria-label": "Repositories in this check" });
  const slots = new Map(), btns = new Map();
  const select = (it) => {
    btns.forEach((b, id) => { b.classList.toggle("is-sel", id === it.id); b.setAttribute("aria-current", id === it.id ? "true" : "false"); });
    slots.forEach((s) => s.replaceChildren()); slots.get(it.id).append(detail(it, ctx)); pane.replaceChildren(detail(it, ctx));
  };
  if (running) {
    const names = hm && a.names ? a.names : [];
    for (const nm of names) ol.append(el("li", "grp__item", el("div", "row row--wait", el("span", "mark mark--running", spin()), el("span", "row__text", el("span", "row__name", nm), el("span", "row__meta", "Waiting to be read")), el("span", "chip chip--run", "Reading"))));
  }
  for (const it of items) {
    const tone2 = it.group === "leak" ? "leak" : it.group === "clear" ? "clear" : "unknown";
    const b = el("button", "row row--" + it.group, mark(tone2, RESULT[m.results[items.indexOf(it)].state]), el("span", "row__text", el("span", "row__name", it.name), el("span", "row__meta", RESULT[m.results[items.indexOf(it)].state], it.finds.value == null ? [" · ", n(it.finds)] : [" · ", n(it.finds), it.finds.value === 1 ? " find" : " finds"])), it.step ? el("span", "row__step", w(STEP, it.step)) : "");
    b.type = "button"; b.addEventListener("click", () => select(it));
    const slot = el("div", "inline"); btns.set(it.id, b); slots.set(it.id, slot);
    ol.append(el("li", "grp__item", b, slot));
  }
  if (items.length || running) list.append(el("section", "grp", el("h2", "grp__h", el("span", "", running ? "Reading, one line each" : "Result, one line each")), ol));
  else if (!first) list.append(el("p", "empty", "No repositories were listed in this check."));
  else list.append(el("p", "empty", "When a check runs, each repository gets one line here with its result."));
  const pick = items.find((x) => x.group === "leak") || items.find((x) => x.group === "unread") || items[0];
  if (pick) select(pick);
  else pane.append(el("div", "pane__none", el("p", "ink2", running ? "Results appear in the list as each repository is read." : "Select a repository to see its next step.")));
  void q;
  root.append(shell({ screen: "check-all", state, title: "Check all now", sub: first ? "No check has run yet" : m.started ? "Started " + stamp(m.started) : "Not started", running, list, pane, status: first ? "Nothing has been checked yet." : statusLine(a, running, !first && m.finished.value ? "Finished " + stamp(m.finished.value) + ". " : ""), badges: {} }));
}

/* ---------- boot ---------- */
export async function boot({ screen }) {
  const root = document.getElementById("app");
  const p = params();
  const state = p.state || null;
  if (state === "light" || state === "dark") appearance(state);
  const a = await load(screen, state);
  const need = { home: "status", repositories: "status", rules: "rules", "menu-bar": "status", "check-all": "report" }[screen];
  if (!a[need]) return failed(root);
  if (screen === "check-all") {
    if (a.report.state === "failed") a.error = (await getJson("error/engine_unavailable.json") || {}).error;
    if (a.report.state === "running") { const r = await getJson("repositories/full.json"); a.names = r ? r.repositories.map((x) => x.name) : []; }
  }
  const run = { home, repositories, rules, "menu-bar": menuBar, "check-all": checkAll }[screen];
  run(a, state, root);
}
export { home, repositories, rules, menuBar, checkAll };
