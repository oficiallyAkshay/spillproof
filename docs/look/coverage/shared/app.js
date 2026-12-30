/* Coverage: a grid of repositories by rules. Each cell says what that rule found in that repository. Every value is a contract field. */
import { esc, W, mark, n, date, day, dur, age, sample, STATE } from "../../tide/shared/app.js";
import { loadHome, loadRepos, loadRules, loadCheck, loadMenu } from "../data/load.js";

const APPEAR = STATE === "light" || STATE === "dark" ? `<span>Appearance: ${STATE === "dark" ? "Dark" : "Light"}</span>` : "";
const TABS = [["home", "Home", "../home/"], ["repositories", "Repositories", "../repositories/"], ["rules", "Rules", "../rules/"], ["check-all", "Check all now", "../check-all/"]];
function page(cur, title, end, body, open = 0) {
  const tabs = TABS.map(([id, label, href]) => `<a href="${href}?state=${esc(STATE)}" ${id === cur ? 'aria-current="page"' : ""}>${label}${id === "home" && open ? `<span class="pip" aria-label="${open} open">${n(open)}</span>` : ""}</a>`).join("");
  document.getElementById("root").innerHTML = `<div class="cv"><header class="cv-bar"><b>Spillproof</b><h1>${esc(title)}</h1><div class="cv-end">${end}${APPEAR}</div></header><nav class="cv-tabs" aria-label="Sections">${tabs}</nav><main class="cv-main">${body}</main></div>`;
}
const order = { leak_open: 0, unreadable: 1, not_checked: 2, clear: 3 };
const sorted = (l) => [...l].sort((a, b) => order[a.state] - order[b.state]);
const SH = { hit: '<path d="M8 1.5 15 14H1z" fill="currentColor"/>', ok: '<circle cx="8" cy="8" r="3.5" fill="currentColor"/>', un: '<path d="M2 14 14 2M2 8 8 2M8 14 14 8" stroke="currentColor" stroke-width="2"/>', no: '<circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/>' };
const word = { hit: "found something", ok: "found nothing", un: "not read", no: "not checked yet" };
/* what one rule found in one repository */
function verdict(repo, ruleId) {
  if (repo.state === "unreadable") return ["un", null];
  if (repo.state === "not_checked") return ["no", null];
  const k = repo.finds.by_kind.find((x) => x.kind === ruleId);
  return k ? ["hit", k.count] : ["ok", 0];
}
const glyph = (v, count) => `<span class="g" data-v="${v}"><svg viewBox="0 0 16 16" aria-hidden="true">${SH[v]}</svg>${v === "hit" && count > 1 ? `<i class="num">${n(count)}</i>` : ""}</span>`;
function grid(repos, checks, o = {}) {
  if (!repos.length) return `<div class="empty">No repositories are watched yet.</div>`;
  const head = checks.map((c) => `<th scope="col"><span>${esc(W.kind[c.id] ?? c.id)}</span></th>`).join("");
  const rows = sorted(repos).map((r) => `<tr class="${r.state}"><th scope="row"><span class="mono">${esc(r.name)}</span>${o.state ? `<small>${mark(r.state)}</small>` : ""}</th>${checks.map((c) => { const [v, cnt] = verdict(r, c.id); return `<td data-tip="${esc(`<b class='mono'>${r.name}</b><br>${W.kind[c.id] ?? c.id}: ${word[v]}`)}" tabindex="0" aria-label="${esc(r.name + ", " + (W.kind[c.id] ?? c.id) + ", " + word[v])}">${glyph(v, cnt)}</td>`; }).join("")}${o.total ? `<td class="tot num">${r.finds.total == null ? "–" : n(r.finds.total)}</td>` : ""}</tr>`).join("");
  return `<div class="gridwrap"><table class="cov"><thead><tr><th scope="col" class="corner">Repository</th>${head}${o.total ? `<th scope="col" class="tot"><span>All finds</span></th>` : ""}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
const key = `<div class="key" aria-label="Key">${["hit", "ok", "un", "no"].map((v) => `${glyph(v, 0)} ${word[v][0].toUpperCase() + word[v].slice(1)}`).join("<span></span>")}</div>`;
const tl = (runs) => `<ul class="tl" aria-label="Runs, oldest to newest">${runs.map((r) => `<li data-o="${r.outcome}" tabindex="0" aria-label="${esc(date(r.started_at) + ", " + W.outcome[r.outcome] + ", " + n(r.finds.total) + " finds")}" data-tip="${esc(`<b>${date(r.started_at)}</b><br>${W.outcome[r.outcome]}, ${W.scope[r.scope]}<br>Took: ${r.duration_ms.value == null ? W.why[r.duration_ms.unknown_reason] : dur(r.duration_ms.value)}`)}"><b class="num">${r.finds.total == null ? "–" : n(r.finds.total)}</b><span>${esc(day(r.started_at))}</span></li>`).join("")}</ul>`;
const fig = (l, v, tone) => `<div class="cf" ${tone ? `data-t="${tone}"` : ""}><b class="num">${n(v)}</b><span>${esc(l)}</span></div>`;

export async function overview() {
  const { st, runs, repos, rules, prog } = await loadHome();
  const t = st.totals, lk = st.leaking_now.state;
  const list = [...runs.runs].sort((a, b) => a.started_at.localeCompare(b.started_at));
  const un = repos.repositories.filter((r) => r.state === "unreadable");
  const banner = lk === "yes" ? `<div class="strip leak">${mark("leak_open", `${n(t.open_now)} ${t.open_now === 1 ? "leak" : "leaks"} open now`)}<span>${esc(st.open_leaks.map((l) => `${l.repository}: ${W.step[l.next_step] ?? l.next_step}`).join(". "))}</span></div>` : lk === "unknown" ? `<div class="strip warn">${mark("not_checked", "No record yet")}<span>Run Check all now to find out.</span></div>` : un.length ? `<div class="strip warn">${mark("unreadable", `No leak found, ${n(un.length)} not read`)}<span class="mono">${esc(un.map((r) => r.name).join(", "))}</span></div>` : `<div class="strip">${mark("clear", "All clear")}<span>No leak is open in any repository.</span></div>`;
  const run = prog ? `<div class="strip info">${mark("running", `A check is running: ${n(prog.repositories_checked)} of ${n(prog.repositories_total)} repositories done`)}</div>` : "";
  page("home", "Home", `<span>Updated ${esc(date(st.generated_at))}</span><a class="btn primary" href="../check-all/?state=before-first">Check all now</a>`,
    `${run}${banner}<div class="cfs">${fig("Open now", t.open_now, t.open_now ? "leak" : "")}${fig("Repositories checked", t.repositories_checked)}${fig("Runs", t.runs)}${fig("Leaks found", t.leaks_found)}</div><p class="sub">Totals for ${esc(day(st.range.from))} to ${esc(day(st.range.to))}.</p>
    <section><h2>What each rule found in each repository</h2>${grid(repos.repositories, rules.checks)}${key}</section>
    <section><h2>Runs, oldest to newest</h2>${list.length ? tl(list) : `<div class="empty">No runs yet. Run Check all now to start the record.</div>`}<p class="sub">Number: finds in that run. ${n(runs.runs.length)} of ${n(runs.page.total)} runs shown.</p></section>`, t.open_now || 0);
}
export async function repositories() {
  const { st, repos, rules, prog } = await loadRepos();
  const open = repos.totals.by_state.find((s) => s.state === "leak_open")?.count ?? 0;
  const un = repos.repositories.filter((r) => r.state === "unreadable");
  const sum = `<div class="cfs">${repos.totals.by_state.map((s) => fig(W.state[s.state], s.count, s.state === "leak_open" && s.count ? "leak" : "")).join("")}${fig("Repositories", repos.totals.repositories)}</div>`;
  const run = prog ? `<div class="strip info">${mark("running", `A check is running: ${n(prog.repositories_checked)} of ${n(prog.repositories_total)} repositories done`)}</div>` : "";
  const warn = un.length ? `<div class="strip warn">${mark("unreadable", `${n(un.length)} not read`)}<span class="mono">${esc(un.map((r) => r.name).join(", "))}: ${esc(W.why.unreadable)}.</span></div>` : "";
  const last = repos.repositories.length ? `<ul class="lastl">${sorted(repos.repositories).map((r) => `<li><span class="mono">${esc(r.name)}</span><span>${r.last_check.value ? "Last check " + esc(date(r.last_check.value)) : esc(W.why[r.last_check.unknown_reason])}</span></li>`).join("")}</ul>` : "";
  page("repositories", "Repositories", `<span>Updated ${esc(date(repos.generated_at))}</span><a class="btn primary" href="../check-all/?state=before-first">Check all now</a>`, `${run}${warn}${sum}<section><h2>Finds, with the state of each repository</h2>${grid(repos.repositories, rules.checks, { state: true, total: true })}${key}</section><section><h2>Last check</h2>${last}</section>`, open);
}
export async function rules() {
  const { rules: r, repos } = await loadRules();
  const pl = r.private_list;
  const lab = pl.state === "in_use" ? "Private list in use" : pl.state === "not_in_use" ? "Private list not in use" : "Private list not known";
  const warn = pl.state === "in_use" ? "" : `<div class="strip warn">${mark("unreadable", lab)}<span>${pl.state === "not_in_use" ? "Checks for your private words are off." : esc(W.why[pl.unknown_reason] ?? "Not known")}</span></div>`;
  const blocks = r.checks.map((c) => `<section class="rb"><div class="rh"><h2>${esc(W.kind[c.id] ?? c.id)}</h2>${c.id === "private_word" && pl.state === "in_use" ? `<span class="flag">Private list in use</span>` : ""}</div><p>${esc(c.text)}</p><div class="mini" aria-label="Result per repository">${sorted(repos.repositories).map((x) => { const [v, cnt] = verdict(x, c.id); return `<span class="m" tabindex="0" data-tip="${esc(`<b class='mono'>${x.name}</b><br>${word[v]}`)}" aria-label="${esc(x.name + ", " + word[v])}">${glyph(v, cnt)}<small class="mono">${esc(x.name)}</small></span>`; }).join("")}</div></section>`).join("");
  page("rules", "Rules", `<span>${n(r.checks.length)} checks. No private word is ever shown.</span>`, `${warn}${blocks}${key}`);
}
export async function checkAll() {
  const { report: r, repos, kind } = await loadCheck();
  const rules = await sample("rules", "full");
  let head, btn = `<a class="btn primary" href="?state=running">Check all now</a>`, body = "";
  if (kind === "actions") head = `<div class="strip">${mark("not_checked", "No check has run yet")}<span>Check all now reads every public repository on this Mac, a few at a time.</span></div>`;
  else {
    const done = r.repositories_checked, total = r.repositories_total;
    const s = r.state === "running" ? mark("running", "Checking") : r.state === "failed" ? mark("failed", "The check stopped") : r.repositories_unreadable ? mark("unreadable", `Done, ${n(r.repositories_unreadable)} not read`) : mark("clear", "Done");
    if (r.state === "failed") btn = `<a class="btn primary" href="?state=running">Check again</a>`;
    head = `<div class="strip ${r.state === "failed" ? "leak" : r.state === "running" ? "info" : ""}">${s}<span class="num">${n(done)} of ${n(total)} repositories ${r.state === "running" ? "done" : r.state === "failed" ? "were done when it stopped" : "checked"}. Started ${esc(date(r.started_at))}.</span></div><div class="bar-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${(done / Math.max(total, 1)) * 100}%"></i></div>`;
    const cells = r.results?.length ? r.results.map((x) => ({ name: x.repository, state: x.state, finds: x.finds })) : repos.repositories.map((x, i) => ({ name: x.name, state: i < done ? "clear" : "not_checked", finds: { total: i < done ? 0 : null, by_kind: [] } }));
    body = `<section><h2>Each repository, as it answers</h2>${grid(cells, rules.checks, { total: true, state: true })}${key}</section>`;
  }
  page("check-all", "Check all now", btn, `${head}${body}`);
}
export async function menuBar() {
  const { st, repos, rep } = await loadMenu();
  const lk = st.leaking_now.state, open = st.totals.open_now;
  const item = rep?.state === "running" ? mark("running", `${n(rep.repositories_checked)}/${n(rep.repositories_total)}`) : lk === "yes" ? mark("leak_open", n(open)) : lk === "unknown" ? mark("not_checked", "None yet") : rep?.results?.some((x) => x.state === "unreadable") ? mark("unreadable", n(rep.results.filter((x) => x.state === "unreadable").length)) : mark("clear", n(open));
  const head = rep?.state === "running" ? mark("running", `Checking: ${n(rep.repositories_checked)} of ${n(rep.repositories_total)}`) : lk === "yes" ? mark("leak_open", `${n(open)} ${open === 1 ? "leak" : "leaks"} open now`) : lk === "unknown" ? mark("not_checked", "No record yet") : mark("clear", "All clear");
  const tiles = sorted(repos.repositories).map((r) => `<span class="tile" data-s="${r.state}" title="${esc(r.name)}" role="img" aria-label="${esc(r.name + ", " + W.state[r.state])}">${mark(r.state, "")}</span>`).join("");
  document.getElementById("root").innerHTML = `<div class="menubar"><span>Spillproof</span><button class="mitem" aria-label="Spillproof status" aria-expanded="true">${item}</button><span>${APPEAR}Sat 9:30 AM</span></div><div class="stage"><div class="panel" role="dialog" aria-label="Spillproof"><div style="font-weight:600">${head}</div>${tiles ? `<div class="tiles" aria-label="One square per repository">${tiles}</div><div class="sub">One square per repository, worst first.</div>` : ""}<a class="btn primary" href="../check-all/?state=before-first">Check all now</a></div></div>`;
}
