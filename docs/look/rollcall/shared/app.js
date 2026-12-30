/* Roll call: one list, one row per repository, read top to bottom like a register. Every number is a contract field. */
import { esc, W, mark, n, date, day, dur, age, STATE } from "../../tide/shared/app.js";
import { loadHome, loadRepos, loadRules, loadCheck, loadMenu } from "../data/load.js";

const APPEAR = STATE === "light" || STATE === "dark" ? `<span>Appearance: ${STATE === "dark" ? "Dark" : "Light"}</span>` : "";
const TABS = [["home", "Home", "../home/"], ["repositories", "Repositories", "../repositories/"], ["rules", "Rules", "../rules/"], ["check-all", "Check all now", "../check-all/"]];
function page(cur, lead, body, open = 0) {
  const tabs = TABS.map(([id, label, href]) => `<a href="${href}?state=${esc(STATE)}" ${id === cur ? 'aria-current="page"' : ""}>${label}${id === "home" && open ? `<span class="pip" aria-label="${open} open">${n(open)}</span>` : ""}</a>`).join("");
  document.getElementById("root").innerHTML = `<header class="rc-top"><b>Spillproof</b><nav aria-label="Sections">${tabs}</nav>${APPEAR}</header><main class="rc-main">${lead}${body}</main>`;
  document.querySelectorAll(".roll").forEach(() => {});
}
const repoSort = (list) => { const o = { leak_open: 0, unreadable: 1, not_checked: 2, clear: 3 }; return [...list].sort((a, b) => o[a.state] - o[b.state]); };
const kinds = (r) => r.finds.by_kind.map((k) => `${W.kind[k.kind] ?? k.kind} ${n(k.count)}`).join(", ");
function roll(repos, range) {
  if (!repos.length) return `<div class="empty">No repositories are watched yet.</div>`;
  const t0 = Date.parse(range.from), t1 = Date.parse(range.to);
  return `<ol class="roll">${repoSort(repos).map((r) => {
    const fresh = r.last_check.value ? Math.max(0, Math.min(1, (Date.parse(r.last_check.value) - t0) / (t1 - t0))) : 0;
    return `<li class="row ${r.state}"><span class="who mono">${esc(r.name)}</span>${mark(r.state)}<span class="when" aria-label="Last check">${r.last_check.value ? esc(date(r.last_check.value)) : esc(W.why[r.last_check.unknown_reason])}</span><span class="rec" aria-hidden="true"><i style="width:${fresh * 100}%"></i></span><span class="fnd num">${r.finds.total == null ? "Not known" : n(r.finds.total) + (r.finds.total === 1 ? " find" : " finds")}</span>${r.finds.by_kind.length ? `<span class="kd">${esc(kinds(r))}</span>` : ""}</li>`;
  }).join("")}</ol>`;
}
const cell = (r) => `<li class="run" data-o="${r.outcome}" tabindex="0" aria-label="${esc(date(r.started_at) + ", " + W.outcome[r.outcome] + ", " + n(r.finds.total) + " finds")}" data-tip="${esc(`<b>${date(r.started_at)}</b><br>${W.outcome[r.outcome]}, ${W.scope[r.scope]}<br>Took: ${r.duration_ms.value == null ? W.why[r.duration_ms.unknown_reason] : dur(r.duration_ms.value)}`)}"><b class="num">${r.finds.total == null ? "–" : n(r.finds.total)}</b><span>${esc(day(r.started_at))}</span></li>`;

export async function overview() {
  const { st, runs, repos, rules, prog } = await loadHome();
  const t = st.totals, by = Object.fromEntries(repos.totals.by_state.map((s) => [s.state, s.count]));
  const list = [...runs.runs].sort((a, b) => a.started_at.localeCompare(b.started_at));
  const un = repos.repositories.filter((r) => r.state === "unreadable");
  const lk = st.leaking_now.state;
  const head = lk === "yes" ? `${mark("leak_open", `${n(t.open_now)} of ${n(repos.totals.repositories)} repositories ${t.open_now === 1 ? "has" : "have"} a leak open`)}` : lk === "unknown" ? mark("not_checked", `${n(repos.totals.repositories)} repositories, no record yet`) : un.length ? mark("unreadable", `No leak found, ${n(un.length)} not read`) : mark("clear", `All ${n(repos.totals.repositories)} repositories answered clear`);
  const lead = `<section class="lead ${lk}"><h1>${head}</h1><p class="sub">Totals for ${esc(day(st.range.from))} to ${esc(day(st.range.to))}: ${n(t.runs)} runs, ${n(t.repositories_checked)} repositories checked, ${n(t.leaks_found)} ${t.leaks_found === 1 ? "leak" : "leaks"} found.</p>${prog ? `<p class="run-line">${mark("running", `A check is running: ${n(prog.repositories_checked)} of ${n(prog.repositories_total)} repositories done`)}</p>` : ""}<a class="btn primary" href="../check-all/?state=before-first">Check all now</a></section>`;
  const body = `<section><h2>The roll</h2><p class="sub">Worst first. The thin bar is how recent the last check is inside the range.</p>${roll(repos.repositories, st.range)}</section>
  <section><h2>Runs, oldest to newest</h2>${list.length ? `<ul class="runs" aria-label="Runs">${list.map(cell).join("")}</ul><p class="sub">Number in each box: finds in that run. ${n(runs.runs.length)} of ${n(runs.page.total)} runs shown.</p>` : `<div class="empty">No runs yet. Run Check all now to start the record.</div>`}</section>
  <section><h2>What was found</h2>${t.by_kind.length ? `<ul class="kinds2">${t.by_kind.map((k) => `<li><span>${esc(W.kind[k.kind] ?? k.kind)}</span><b class="num">${n(k.count)}</b></li>`).join("")}</ul>` : `<div class="empty">${t.leaks_found === 0 ? "Nothing was found in this range." : "Not known"}</div>`}</section>
  <section><h2>Rules in force</h2><p>${n(rules.checks.length)} checks. <a href="../rules/?state=${esc(STATE)}">See the rules</a></p></section>`;
  page("home", lead, body, t.open_now || 0);
}
export async function repositories() {
  const { st, repos, prog } = await loadRepos();
  const open = repos.totals.by_state.find((s) => s.state === "leak_open")?.count ?? 0;
  const lead = `<section class="lead"><h1>${n(repos.totals.repositories)} ${repos.totals.repositories === 1 ? "repository" : "repositories"} watched</h1><p class="num">${repos.totals.by_state.map((s) => `${W.state[s.state]} ${n(s.count)}`).join(" · ")}</p>${prog ? `<p class="run-line">${mark("running", `A check is running: ${n(prog.repositories_checked)} of ${n(prog.repositories_total)} done`)}</p>` : ""}</section>`;
  const un = repos.repositories.filter((r) => r.state === "unreadable");
  const note = un.length ? `<section class="banner warn"><div class="body"><div class="t">${mark("unreadable", `${n(un.length)} not read`)}</div><div class="mono">${esc(un.map((r) => r.name).join(", "))}: ${esc(W.why.unreadable)}. No leak was seen in what was read.</div></div></section>` : "";
  const leaks = (st.open_leaks ?? []).map((l) => `<div class="leak" role="listitem"><span class="mono">${esc(l.repository)}</span><span>${esc(W.kind[l.kind] ?? l.kind)} <span class="age">open ${esc(age(l.age_ms))}</span></span><span class="step">${esc(W.step[l.next_step] ?? l.next_step)}</span></div>`).join("");
  page("repositories", lead, `${note}${leaks ? `<section><h2>Open now, with the next step</h2><div role="list" class="leaks">${leaks}</div></section>` : ""}<section><h2>Every repository</h2>${roll(repos.repositories, st.range)}</section>`, open);
}
export async function rules() {
  const { rules: r, repos } = await loadRules();
  const pl = r.private_list;
  const found = (id) => repos.repositories.filter((x) => x.finds.by_kind.some((k) => k.kind === id)).length;
  const lab = pl.state === "in_use" ? "Private list in use" : pl.state === "not_in_use" ? "Private list not in use" : "Private list not known";
  const lead = `<section class="lead"><h1>${n(r.checks.length)} checks, applied to every repository</h1><p>${mark(pl.state === "in_use" ? "clear" : "unreadable", lab)}. No private word is ever shown.</p></section>`;
  const warn = pl.state === "in_use" ? "" : `<section class="banner warn"><div class="body"><div class="t">${mark("unreadable", lab)}</div><div>${pl.state === "not_in_use" ? "Checks for your private words are off." : esc(W.why[pl.unknown_reason] ?? "Not known")}</div></div></section>`;
  page("rules", lead, `${warn}<ol class="rules2">${r.checks.map((c, i) => `<li><span class="no num">${n(i + 1)}</span><div><b>${esc(W.kind[c.id] ?? c.id)}</b><div>${esc(c.text)}</div></div><span class="hit num" data-z="${found(c.id) ? 0 : 1}">${found(c.id) ? `Found in ${n(found(c.id))} ${found(c.id) === 1 ? "repository" : "repositories"}` : "Found nowhere"}</span></li>`).join("")}</ol>`);
}
export async function checkAll() {
  const { report: r, repos, kind } = await loadCheck();
  let lead, rows = "";
  const names = repos.repositories.map((x) => x.name);
  if (kind === "actions") lead = `<section class="lead"><h1>${mark("not_checked", "No check has run yet")}</h1><p>Check all now reads every public repository on this Mac, a few at a time.</p><a class="btn primary" href="?state=running">Check all now</a></section>`;
  else {
    const done = r.repositories_checked, total = r.repositories_total;
    const state = r.state === "running" ? mark("running", "Checking") : r.state === "failed" ? mark("failed", "The check stopped") : r.repositories_unreadable ? mark("unreadable", `Done, ${n(r.repositories_unreadable)} not read`) : mark("clear", "Done");
    lead = `<section class="lead ${r.state === "failed" ? "yes" : ""}"><h1>${state}</h1><p class="num">${n(done)} of ${n(total)} repositories ${r.state === "running" ? "done" : r.state === "failed" ? "were done when it stopped" : "checked"}. Started ${esc(date(r.started_at))}.</p><div class="bar-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${(done / Math.max(total, 1)) * 100}%"></i></div><a class="btn primary" href="?state=running">${r.state === "failed" ? "Check again" : "Check all now"}</a></section>`;
    rows = r.results.length ? `<ol class="roll">${r.results.map((x) => `<li class="row ${x.state}"><span class="who mono">${esc(x.repository)}</span>${mark(x.state)}<span class="fnd num">${x.finds.total == null ? "Not known" : n(x.finds.total) + (x.finds.total === 1 ? " find" : " finds")}</span>${x.finds.by_kind.length ? `<span class="kd">${esc(kinds(x))}</span>` : ""}</li>`).join("")}</ol>` : `<ol class="roll">${names.map((nm, i) => `<li class="row ${i < done ? "clear" : "not_checked"}"><span class="who mono">${esc(nm)}</span>${mark(i < done ? "clear" : "not_checked", i < done ? "Done" : "Waiting")}</li>`).join("")}</ol>`;
  }
  page("check-all", lead, rows ? `<section><h2>As each repository answers</h2>${rows}</section>` : "");
}
export async function menuBar() {
  const { st, repos, rep } = await loadMenu();
  const lk = st.leaking_now.state, open = st.totals.open_now;
  const item = rep?.state === "running" ? mark("running", `${n(rep.repositories_checked)}/${n(rep.repositories_total)}`) : lk === "yes" ? mark("leak_open", n(open)) : lk === "unknown" ? mark("not_checked", "None yet") : rep?.results?.some((x) => x.state === "unreadable") ? mark("unreadable", n(rep.results.filter((x) => x.state === "unreadable").length)) : mark("clear", n(open));
  const head = rep?.state === "running" ? mark("running", `Checking: ${n(rep.repositories_checked)} of ${n(rep.repositories_total)}`) : lk === "yes" ? mark("leak_open", `${n(open)} ${open === 1 ? "leak" : "leaks"} open now`) : lk === "unknown" ? mark("not_checked", "No record yet") : mark("clear", "All clear");
  const rows = repoSort(repos.repositories).slice(0, 5).map((r) => `<li class="row ${r.state}"><span class="who mono">${esc(r.name)}</span>${mark(r.state)}</li>`).join("");
  document.getElementById("root").innerHTML = `<div class="menubar"><span>Spillproof</span><button class="mitem" aria-label="Spillproof status" aria-expanded="true">${item}</button><span>${APPEAR}Sat 9:30 AM</span></div><div class="stage"><div class="panel" role="dialog" aria-label="Spillproof"><div style="font-weight:600">${head}</div>${rows ? `<ol class="roll compact">${rows}</ol>` : ""}<a class="btn primary" href="../check-all/?state=before-first">Check all now</a></div></div>`;
}
