/* Journal: the record told in dated sentences, newest first, like a lab notebook. Every number is a contract field. */
import { esc, W, mark, n, date, day, age, STATE, macFrame, desktop } from "../../tide/shared/app.js";
import { loadHome, loadRepos, loadRules, loadCheck, loadMenu } from "../data/load.js";

const NAV = [["home", "Home", "../home/"], ["repositories", "Repositories", "../repositories/"], ["rules", "Rules", "../rules/"]];
const APPEAR = STATE === "light" || STATE === "dark" ? `<p class="sub">Appearance: ${STATE === "dark" ? "Dark" : "Light"}</p>` : "";
const KIND = (k) => W.kind[k] ?? k;
const STEP = (s) => W.step[s] ?? s ?? "Not known";
const plural = (c, a, b) => (c === 1 ? a : b);
const kinds = (f) => f.by_kind.map((k) => `${KIND(k.kind)} ${n(k.count)}`).join(", ");
const ORDER = { leak_open: 0, unreadable: 1, not_checked: 2, clear: 3 };
const sorted = (l) => [...l].sort((a, b) => ORDER[a.state] - ORDER[b.state]);
const OUT = { clear: "clear", leaks_found: "leak_open", failed: "failed", running: "running", stopped: "not_checked" };
const SAY = { clear: "found nothing", leaks_found: "found leaks", failed: "failed", running: "is still running", stopped: "was stopped" };

function page(cur, title, lede, body, open = 0) {
  const nav = NAV.map(([id, l, h]) => `<a href="${h}?state=${esc(STATE)}" ${id === cur ? 'aria-current="page"' : ""}>${l}${id === "home" && open ? ` <span class="pip" aria-label="${open} open">${n(open)}</span>` : ""}</a>`).join("");
  document.getElementById("root").innerHTML = macFrame(`<div class="jr"><aside class="jr-toc"><b class="jr-name">Spillproof</b><nav aria-label="Sections">${nav}<a href="../check-all/?state=before-first" ${cur === "check-all" ? 'aria-current="page"' : ""}>Check all now</a></nav>${APPEAR}</aside><main class="jr-page"><h1>${title}</h1><p class="lede">${lede}</p>${body}</main></div>`);
}
const progLine = (p) => (p ? `<p class="entry run">${mark("running", `A check is running: ${n(p.repositories_checked)} of ${n(p.repositories_total)} repositories done`)}</p><div class="bar-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${p.repositories_total}" aria-valuenow="${p.repositories_checked}"><i style="width:${(p.repositories_checked / Math.max(p.repositories_total, 1)) * 100}%"></i></div>` : "");

export async function overview() {
  const { st, runs, repos, rules, prog } = await loadHome();
  const t = st.totals, lk = st.leaking_now.state, leaks = st.open_leaks ?? [];
  const title = lk === "yes" ? `${mark("leak_open", `${n(t.open_now)} ${plural(t.open_now, "leak is", "leaks are")} open`)}` : lk === "unknown" ? mark("not_checked", "Nothing is on record yet") : mark("clear", "Nothing is open");
  const lede = t.runs == null ? `${esc(W.why[t.unknown_reason] ?? "Not known")}. Run Check all now to start the record.` : `Between ${esc(day(st.range.from))} and ${esc(day(st.range.to))} there ${plural(t.runs, "was", "were")} ${n(t.runs)} ${plural(t.runs, "run", "runs")} over ${n(repos.totals.repositories)} ${plural(repos.totals.repositories, "repository", "repositories")}. ${n(t.leaks_found)} ${plural(t.leaks_found, "leak was", "leaks were")} found and ${n(t.fixed)} fixed.`;
  const open = leaks.map((l) => `<p class="entry leak"><b class="mono">${esc(l.repository)}</b>: a ${esc(KIND(l.kind))} has been open for ${esc(age(l.age_ms))}. Next, <b>${esc(STEP(l.next_step))}</b>.</p>`).join("");
  const list = [...runs.runs].sort((a, b) => b.started_at.localeCompare(a.started_at));
  const log = list.length ? list.map((r) => `<article class="day"><time>${esc(date(r.started_at))}</time><p>${mark(OUT[r.outcome] ?? "not_checked", W.outcome[r.outcome])} A check of ${esc((W.scope[r.scope] ?? "").toLowerCase())} ${SAY[r.outcome] ?? ""}${r.finds.total == null ? "" : `, ${n(r.finds.total)} ${plural(r.finds.total, "find", "finds")}`}.</p></article>`).join("") + `<p class="sub">${n(runs.runs.length)} of ${n(runs.page.total)} entries shown.</p>` : `<p class="entry">No runs are written down yet.</p>`;
  page("home", title, lede, `${progLine(prog)}${open ? `<section><h2>To do</h2>${open}</section>` : ""}<section><h2>The record</h2>${log}</section><section><h2>Rules</h2><p class="entry">${n(rules.checks.length)} checks are applied to every repository. <a href="../rules/?state=${esc(STATE)}">Read them</a>.</p></section>`, t.open_now || 0);
}
export async function repositories() {
  const { st, repos, prog } = await loadRepos();
  const leaks = st.open_leaks ?? [];
  const open = repos.totals.by_state.find((s) => s.state === "leak_open")?.count ?? 0;
  const entries = sorted(repos.repositories).map((r) => { const l = leaks.find((x) => x.repository === r.name); return `<article class="day ${r.state}"><time class="mono">${esc(r.name)}</time><p>${mark(r.state)} ${r.last_check.value ? `Last checked ${esc(date(r.last_check.value))}` : esc(W.why[r.last_check.unknown_reason])}. ${r.finds.total == null ? "Finds are not known." : `${n(r.finds.total)} ${plural(r.finds.total, "find", "finds")}${r.finds.by_kind.length ? `: ${esc(kinds(r.finds))}` : ""}.`}${r.state === "leak_open" ? ` Next, <b>${esc(l ? STEP(l.next_step) : "not known")}</b>.` : ""}</p></article>`; }).join("");
  page("repositories", `${n(repos.totals.repositories)} ${plural(repos.totals.repositories, "repository", "repositories")} under watch`, repos.totals.by_state.map((s) => `${W.state[s.state]} ${n(s.count)}`).join(", ") || "None yet", `${progLine(prog)}<section>${entries || `<p class="entry">No repositories are watched yet.</p>`}</section>`, open);
}
export async function rules() {
  const { rules: r, repos } = await loadRules();
  const pl = r.private_list;
  const found = (id) => repos.repositories.filter((x) => x.finds.by_kind.some((k) => k.kind === id)).length;
  const lab = pl.state === "in_use" ? "Private list in use" : pl.state === "not_in_use" ? "Private list not in use" : "Private list not known";
  page("rules", `${n(r.checks.length)} rules of the check`, `${mark(pl.state === "in_use" ? "clear" : "unreadable", lab)}${pl.state === "unknown" ? ` ${esc(W.why[pl.unknown_reason] ?? "")}` : ""}. No private word is ever shown.`, `<section>${r.checks.length ? r.checks.map((c, i) => `<article class="day"><time class="num">Rule ${n(i + 1)}</time><p><b>${esc(KIND(c.id))}.</b> ${esc(c.text)} ${found(c.id) ? `Found in ${n(found(c.id))} ${plural(found(c.id), "repository", "repositories")}.` : "Found nowhere."}</p></article>`).join("") : `<p class="entry">No rules are listed.</p>`}</section>`);
}
export async function checkAll() {
  const { report: r, repos, kind } = await loadCheck();
  if (kind === "actions") return page("check-all", mark("not_checked", "No check has run yet"), "Check all now reads every public repository on this Mac, a few at a time, and writes each answer here.", `<a class="btn primary" href="?state=running">Check all now</a>`);
  const done = r.repositories_checked, total = r.repositories_total;
  const head = r.state === "running" ? mark("running", "Checking") : r.state === "failed" ? mark("failed", "The check stopped") : r.repositories_unreadable ? mark("unreadable", `Done, ${n(r.repositories_unreadable)} not read`) : mark("clear", "Done");
  const names = repos.repositories.map((x) => x.name);
  const lines = r.results.length ? r.results.map((x) => `<article class="day ${x.state}"><time class="mono">${esc(x.repository)}</time><p>${mark(x.state)} ${x.finds.total == null ? "Finds are not known." : `${n(x.finds.total)} ${plural(x.finds.total, "find", "finds")}${x.finds.by_kind.length ? `: ${esc(kinds(x.finds))}` : ""}.`}</p></article>`).join("") : names.map((nm, i) => `<article class="day"><time class="mono">${esc(nm)}</time><p>${mark(i < done ? "clear" : "not_checked", i < done ? "Done" : "Waiting")}</p></article>`).join("");
  page("check-all", head, `${n(done)} of ${n(total)} repositories ${r.state === "running" ? "done" : r.state === "failed" ? "were done when it stopped" : "checked"}. Started ${esc(date(r.started_at))}.`, `<div class="bar-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${(done / Math.max(total, 1)) * 100}%"></i></div><section><h2>Written as each repository answers</h2>${lines}</section><a class="btn ${r.state === "running" ? "" : "primary"}" href="?state=${r.state === "running" ? "done" : "running"}">${r.state === "running" ? "Stop check" : "Check again"}</a>`);
}
export async function menuBar() {
  const { st, repos, rep } = await loadMenu();
  const lk = st.leaking_now.state, open = st.totals.open_now, leaks = st.open_leaks ?? [];
  const un = repos.repositories.filter((r) => r.state === "unreadable").length;
  const item = rep?.state === "running" ? mark("running", `${n(rep.repositories_checked)}/${n(rep.repositories_total)}`) : lk === "yes" ? mark("leak_open", n(open)) : lk === "unknown" ? mark("not_checked", "None yet") : un ? mark("unreadable", n(un)) : mark("clear", n(open));
  const line = rep?.state === "running" ? `${n(rep.repositories_checked)} of ${n(rep.repositories_total)} repositories done.` : lk === "yes" ? `${esc(leaks[0]?.repository ?? "A repository")} has a ${esc(KIND(leaks[0]?.kind))} open. Next, ${esc(STEP(leaks[0]?.next_step))}.` : lk === "unknown" ? "Nothing is on record yet." : un ? `${n(un)} ${plural(un, "repository was", "repositories were")} not read.` : "Every repository answered clear.";
  const head = rep?.state === "running" ? mark("running", "Checking") : lk === "yes" ? mark("leak_open", `${n(open)} ${plural(open, "leak is", "leaks are")} open`) : lk === "unknown" ? mark("not_checked", "No record yet") : mark("clear", "All clear");
  desktop(item, `<div class="jr-pop"><div class="pv">${head}</div><p>${line}</p><a class="btn primary" href="../check-all/?state=before-first">Check all now</a></div>`);
}
