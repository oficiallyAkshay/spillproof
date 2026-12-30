/* Direction 3, Timeline. Idea: time is the spine. The app is a log you read from now backwards:
   what is open now sits on top, each check is an entry, each repository is a point on the same axis. */
import { el, n, icon, attr, load, params, appearance, failed, reasonText } from "../kit/dom.mjs";
import { homeModel, reposModel, rulesModel, checkModel } from "../kit/model.mjs";
import * as P from "../kit/parts.mjs";
const { w, KIND, STATE, OUTCOME, SCOPE, REASON } = P;

function shell(active, state, body) {
  const nav = el("nav", "tabs"); attr(nav, { "aria-label": "Spillproof" });
  for (const [id, label, ic] of [["home", "Now", "clock"], ["repositories", "Repositories", "repos"], ["rules", "Rules", "rules"]]) {
    const x = el("a", "tabs__t" + (id === active ? " is-on" : ""), icon(ic, 16), label); x.href = "?screen=" + id + (state ? "&state=" + state : ""); if (id === active) x.setAttribute("aria-current", "page"); nav.append(x);
  }
  return el("div", "wrap", el("header", "top", el("span", "top__name", icon("shield", 18), "Spillproof"), nav, P.link("Check all now", "check-all", state === "check-running" ? "running" : "idle", "btn btn--primary")), el("main", "col", ...body));
}
const entry = (cls, when, ...kids) => el("li", "ev " + cls, el("div", "ev__when", when), el("div", "ev__dot"), el("div", "ev__body", ...kids));

function home(root, a, state) {
  const m = homeModel(a, { running: a.src.running }), v = m.verdict;
  const sentence = el("p", "sentence", m.figures[0].fact.value == null ? "Nothing is known about past checks: " + reasonText(m.figures[0].fact).toLowerCase() + "." : ["Over this range spillproof ran ", n(m.figures[0].fact), " checks, read ", n(m.figures[1].fact), " repositories and found ", n(m.figures[2].fact), " leaks."]);
  const log = el("ol", "log");
  log.append(entry("ev--now ev--" + v.tone, el("strong", "", "Now"), el("h1", "now__line", ...P.verdictText(v)), el("p", "ink2", P.verdictSub(v))));
  for (const l of m.leaks) log.append(entry("ev--leak", "Open for " + P.ago(l.age.value), el("strong", "", l.repository), " ", el("span", "ink2", w(KIND, l.kind)), el("div", "", el("span", "btn", P.stepLabel(l.step)))));
  const runs = m.runs.slice().sort((x, y) => Date.parse(y.started) - Date.parse(x.started));
  for (const r of runs) {
    const tone = r.outcome === "leaks_found" ? "leak" : r.outcome === "clear" ? "clear" : r.outcome === "running" ? "running" : "unknown";
    log.append(entry("ev--" + tone, [P.stamp(r.started)], el("strong", "", w(OUTCOME, r.outcome)), " ", el("span", "ink2", w(SCOPE, r.scope)),
      el("div", "ev__facts", r.checked.value == null ? el("span", "chip", reasonText(r.checked)) : [el("span", "", n(r.checked), r.checked.value === 1 ? " repository" : " repositories"), el("span", "", r.finds.value == null ? reasonText(r.finds) : [n(r.finds), r.finds.value === 1 ? " find" : " finds"]), el("span", "ink2", r.duration.value == null ? reasonText(r.duration) : P.dur(r.duration.value))])));
  }
  if (!runs.length) log.append(entry("ev--unknown", "No checks", P.emptyBlock(v.reason ? w(REASON, v.reason) : "Nothing checked yet", "The first check appears here.")));
  root.append(shell("home", state, [sentence, log]));
}
function repositories(root, a, state) {
  const m = reposModel(a);
  const known = m.items.filter((r) => r.last.value), unknown = m.items.filter((r) => !r.last.value);
  const times = known.map((r) => Date.parse(r.last.value)), lo = Math.min(...times), hi = Math.max(...times);
  const axis = el("div", "axis"); attr(axis, { role: "list" });
  known.forEach((r, i) => {
    const pt = el("div", "pt pt--" + P.toneOf(r.state), P.mark(P.toneOf(r.state), w(STATE, r.state)), el("span", "pt__l", r.name)); attr(pt, { role: "listitem" });
    pt.style.left = hi === lo ? "0%" : ((Date.parse(r.last.value) - lo) / (hi - lo)) * 78 + "%"; pt.style.top = (i % 4) * 54 + "px"; axis.append(pt);
  });
  axis.style.height = Math.max(1, Math.min(4, known.length)) * 54 + 8 + "px";
  const body = [el("p", "sentence", n(m.total, "big"), " repositories are watched. ", m.byState.map((x) => el("span", "sumline__s", w(STATE, x.state) + " ", n(x.count))))];
  if (known.length) body.push(el("section", "", el("h2", "h2", "Last check of each"), axis, el("p", "ink2 axis__note", hi === lo ? ["All were last checked ", P.stamp(known[0].last.value), "."] : "Left is the oldest last check, right the newest.")));
  const ul = el("ul", "norec");
  for (const r of m.items.filter((r) => r.state === "leak_open" || !r.last.value)) ul.append(el("li", "norec__r norec__r--" + P.toneOf(r.state), P.mark(P.toneOf(r.state), w(STATE, r.state)), el("strong", "", r.name), el("span", "ink2", r.last.value ? ["Checked ", P.stamp(r.last.value)] : reasonText(r.last)), el("span", "", n(r.finds), r.finds.value == null ? "" : r.finds.value === 1 ? " find" : " finds"), r.step ? el("span", "btn", P.stepLabel(r.step)) : el("span")));
  if (ul.children.length) body.push(el("section", "", el("h2", "h2", "Needs a look"), ul));
  if (!m.items.length) body.push(P.emptyBlock("No repository is watched yet.", "A repository appears here after its first check."));
  root.append(shell("repositories", state, body));
}
function rules(root, a, state) {
  const m = rulesModel(a), l = m.list;
  const note = l.state === "in_use" ? "Your private list is in use." : l.state === "not_in_use" ? "Your private list is not in use. Words of your own are not looked for." : ["Not known whether your private list is in use: ", w(REASON, l.unknown_reason).toLowerCase(), "."];
  const ol = el("ol", "steps");
  for (const c of m.checks) ol.append(el("li", "step", el("strong", "", w(KIND, c.id)), el("span", "ink2", c.text)));
  root.append(shell("rules", state, [el("p", "sentence", note), el("section", "", el("h2", "h2", "Every check, in the order it runs"), ol)]));
}
function menuBar(root, a, state) {
  const m = homeModel(a, { running: a.src.running }), v = m.verdict, c = a.report ? checkModel(a) : null;
  const bar = el("div", "menubar", el("span", "extra extra--sel" + (v.tone === "leak" ? " extra--leak" : ""), icon(v.tone === "leak" ? "leak" : v.tone === "clear" ? "check" : v.tone === "running" ? "run" : "unknown"), v.tone === "leak" ? n(v.count) : ""));
  const pop = el("div", "pop");
  pop.append(el("div", "pop__title", el("strong", "", ...P.verdictText(v)), el("div", "ink2", m.range.to ? "Read " + P.stamp(a.status.generated_at) : "")));
  if (c && v.tone === "running") pop.append(el("p", "ink2 pop__line", ...P.runningLine(c)));
  for (const l of m.leaks) pop.append(el("div", "pop__item", el("span", "", l.repository), el("span", "ink2", "Open for " + P.ago(l.age.value))));
  if (m.unreadable && m.unreadable.count.value) pop.append(el("p", "ink2 pop__line", n(m.unreadable.count), m.unreadable.count.value === 1 ? " repository not read, so not known to be clear" : " repositories not read, so not known to be clear"));
  pop.append(el("hr"), el("div", "pop__item", "Open Spillproof"), attr(el("div", "pop__item", v.tone === "running" ? "Check running…" : "Check all now"), v.tone === "running" ? { "aria-disabled": "true" } : {}), el("div", "pop__item", "Quit Spillproof"));
  root.append(el("div", "desk", bar, pop));
}
function checkAll(root, a, state) {
  const c = checkModel(a);
  const log = el("ol", "log");
  log.append(entry("ev--running", P.stamp(c.started), el("strong", "", "Started"), el("p", "ink2", w(SCOPE, c.scope), c.action ? ", run " + c.action.runId : "")));
  if (c.running) log.append(entry("ev--running", "Now", el("strong", "", "Reading repositories"), el("p", "", ...P.runningLine(c)), el("div", "", el("span", "btn", icon("stop"), "Stop check"), " ", P.link("Keep watching", "home", "check-running"))));
  for (const r of c.results) log.append(entry("ev--" + P.toneOf(r.state), "", el("strong", "", r.repository), " ", el("span", "ink2", w(STATE, r.state)), " ", r.finds.value == null ? el("span", "chip", reasonText(r.finds)) : el("span", "", n(r.finds), r.finds.value === 1 ? " find" : " finds")));
  if (!c.running) log.append(entry(c.state === "failed" ? "ev--unknown" : c.finds.value ? "ev--leak" : "ev--clear", c.finished.value ? P.stamp(c.finished.value) : reasonText(c.finished), el("strong", "", c.state === "failed" ? "The check did not finish" : a.src.first ? "No check has run yet" : "Finished"), el("p", "", c.state === "failed" ? [n(c.checked), " of ", n(c.total), " repositories were read."] : c.finds.value ? [n(c.finds), c.finds.value === 1 ? " leak found." : " leaks found."] : "Nothing leaks."), el("div", "", el("span", "btn btn--primary", icon("run"), c.state === "failed" ? "Check again" : "Check all now"), " ", P.link("Open Repositories", "repositories", "full"))));
  root.append(shell("check", state, [el("h1", "h2", "Check all now"), log]));
}
export async function boot({ screen }) {
  const { state } = params(); const root = document.getElementById("app");
  const a = await load(screen, state); appearance(a.src.appearance);
  const need = { home: ["status", "runs", "repositories"], repositories: ["status", "repositories"], rules: ["rules"], "menu-bar": ["status"], "check-all": ["report"] }[screen] || [];
  if (need.some((k) => !a[k])) return failed(root);
  ({ home, repositories, rules, "menu-bar": menuBar, "check-all": checkAll }[screen] || home)(root, a, state);
}
