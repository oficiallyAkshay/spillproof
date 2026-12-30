/* Sentry: the answer comes first. A tinted band says what to do about the leaks, then what is behind it. Every number is a contract field. */
import { esc, W, mark, n, date, day, age, STATE, macFrame, desktop } from "../../tide/shared/app.js";
import { loadHome, loadRepos, loadRules, loadCheck, loadMenu } from "../data/load.js";

const NAV = [["home", "Home", "../home/"], ["repositories", "Repositories", "../repositories/"], ["rules", "Rules", "../rules/"]];
const APPEAR = STATE === "light" || STATE === "dark" ? `<span class="ap">Appearance: ${STATE === "dark" ? "Dark" : "Light"}</span>` : "";
const KIND = (k) => W.kind[k] ?? k;
const STEP = (s) => W.step[s] ?? s ?? "Not known";
const plural = (c, a, b) => (c === 1 ? a : b);
const find = (f) => (f.total == null ? "Not known" : `${n(f.total)} ${plural(f.total, "find", "finds")}`);
const kinds = (f) => f.by_kind.map((k) => `${KIND(k.kind)} ${n(k.count)}`).join(", ");
const OUT = { clear: "clear", leaks_found: "leak_open", failed: "failed", running: "running", stopped: "not_checked" };

function page(cur, tone, verdict, sub, body) {
  const nav = NAV.map(([id, l, h]) => `<a href="${h}?state=${esc(STATE)}" ${id === cur ? 'aria-current="page"' : ""}>${l}</a>`).join("");
  document.getElementById("root").innerHTML = macFrame(`<div class="sn" data-tone="${tone}"><header class="sn-band"><div class="sn-bar"><nav aria-label="Sections">${nav}</nav>${APPEAR}<a class="btn ${cur === "check-all" ? "" : "primary"}" href="../check-all/?state=before-first">Check all now</a></div><h1>${verdict}</h1>${sub ? `<p class="sn-sub">${sub}</p>` : ""}</header><main class="sn-main">${body}</main></div>`);
}
const running = (p) => (p ? `<p class="sn-run">${mark("running", `A check is running: ${n(p.repositories_checked)} of ${n(p.repositories_total)} repositories done`)}</p>` : "");

export async function overview() {
  const { st, runs, repos, prog } = await loadHome();
  const t = st.totals, lk = st.leaking_now.state, leaks = st.open_leaks ?? [];
  const un = repos.repositories.filter((r) => r.state === "unreadable");
  let tone = "ok", verdict, sub = "";
  if (lk === "yes") { tone = "leak"; verdict = mark("leak_open", `Fix ${n(t.open_now)} ${plural(t.open_now, "leak", "leaks")} now`); sub = leaks.map((l) => `${esc(l.repository)}: ${esc(STEP(l.next_step))}`).join(". "); }
  else if (lk === "unknown") { tone = "idle"; verdict = mark("not_checked", "No answer yet"); sub = `${esc(W.why[st.leaking_now.unknown_reason] ?? "Not known")}. Run Check all now to find out.`; }
  else if (un.length) { tone = "warn"; verdict = mark("unreadable", `No leak seen, ${n(un.length)} not read`); sub = `${esc(un.map((r) => r.name).join(", "))}: ${esc(W.why.unreadable)}.`; }
  else verdict = mark("clear", "Nothing is leaking");
  const todo = leaks.length ? `<ol class="todo">${leaks.map((l) => `<li><b>${esc(STEP(l.next_step))}</b><span class="mono">${esc(l.repository)}</span><span>${esc(KIND(l.kind))}, open ${esc(age(l.age_ms))}</span></li>`).join("")}</ol>` : `<p class="none">${lk === "unknown" ? "Nothing to do until a check has run." : "Nothing to do."}</p>`;
  const fig = (l, v) => `<div><dt>${l}</dt><dd class="num">${n(v)}</dd></div>`;
  const facts = `<dl class="facts">${fig("Open now", t.open_now)}${fig("Repositories watched", repos.totals.repositories)}${fig("Runs", t.runs)}${fig("Leaks found", t.leaks_found)}${fig("Fixed", t.fixed)}</dl><p class="sub">${t.runs == null ? "" : `Totals for ${esc(day(st.range.from))} to ${esc(day(st.range.to))}.`}</p>`;
  const last = [...runs.runs].sort((a, b) => b.started_at.localeCompare(a.started_at));
  const lastHtml = last.length ? `<ul class="runs">${last.map((r) => `<li><span>${esc(date(r.started_at))}</span>${mark(OUT[r.outcome] ?? "not_checked", W.outcome[r.outcome])}<span class="num">${esc(find(r.finds))}</span></li>`).join("")}</ul><p class="sub">${n(runs.runs.length)} of ${n(runs.page.total)} runs shown.</p>` : `<p class="none">No runs yet.</p>`;
  page("home", tone, verdict, sub, `${running(prog)}<div class="cols"><section><h2>Do this</h2>${todo}</section><section><h2>Behind it</h2>${facts}</section></div><section><h2>Latest checks</h2>${lastHtml}</section>`);
}
export async function repositories() {
  const { st, repos, prog } = await loadRepos();
  const leaks = st.open_leaks ?? [], all = repos.repositories;
  const need = all.filter((r) => r.state === "leak_open" || r.state === "unreadable"), fine = all.filter((r) => !need.includes(r));
  const tone = need.some((r) => r.state === "leak_open") ? "leak" : need.length ? "warn" : all.length ? "ok" : "idle";
  const verdict = need.length ? mark(tone === "leak" ? "leak_open" : "unreadable", `${n(need.length)} ${plural(need.length, "repository needs", "repositories need")} you`) : all.length ? mark("clear", "No repository needs you") : mark("not_checked", "No repositories are watched yet");
  const cards = need.map((r) => { const l = leaks.find((x) => x.repository === r.name); return `<article class="card ${r.state}"><h2 class="mono">${esc(r.name)}</h2>${mark(r.state)}<p>${r.state === "unreadable" ? esc(W.why.unreadable) : `${esc(find(r.finds))}: ${esc(kinds(r.finds) || "Not known")}`}</p><p class="step">${r.state === "leak_open" ? esc(l ? STEP(l.next_step) : "Next step not known") : "Make it readable, then check again"}</p></article>`; }).join("");
  const fineHtml = fine.length ? `<ul class="fine">${fine.map((r) => `<li><span class="mono">${esc(r.name)}</span>${mark(r.state)}<span>${r.last_check.value ? esc(date(r.last_check.value)) : esc(W.why[r.last_check.unknown_reason])}</span></li>`).join("")}</ul>` : `<p class="none">${all.length ? "Every repository needs you." : "Nothing to show."}</p>`;
  page("repositories", tone, verdict, `${n(repos.totals.repositories)} ${plural(repos.totals.repositories, "repository", "repositories")} watched. ${repos.totals.by_state.map((s) => `${W.state[s.state]} ${n(s.count)}`).join(", ")}`, `${running(prog)}${cards ? `<section><h2>Needs you</h2><div class="cards">${cards}</div></section>` : ""}<section><h2>${cards ? "Fine for now" : "Every repository"}</h2>${fineHtml}</section>`);
}
export async function rules() {
  const { rules: r, repos } = await loadRules();
  const pl = r.private_list;
  const found = (id) => repos.repositories.filter((x) => x.finds.by_kind.some((k) => k.kind === id)).length;
  const lab = pl.state === "in_use" ? "Private list in use" : pl.state === "not_in_use" ? "Private list not in use" : "Private list not known";
  const tone = pl.state === "in_use" ? "ok" : "warn";
  const body = `<div class="cards">${r.checks.map((c) => `<article class="card"><h2>${esc(KIND(c.id))}</h2><p>${esc(c.text)}</p><p class="step">${found(c.id) ? `Found in ${n(found(c.id))} ${plural(found(c.id), "repository", "repositories")}` : "Found nowhere"}</p></article>`).join("")}</div>`;
  page("rules", tone, `${n(r.checks.length)} checks guard every repository`, `${mark(pl.state === "in_use" ? "clear" : "unreadable", lab)}${pl.state === "unknown" ? ` ${esc(W.why[pl.unknown_reason] ?? "")}` : ""}. No private word is ever shown.`, body);
}
export async function checkAll() {
  const { report: r, repos, kind } = await loadCheck();
  const names = repos.repositories.map((x) => x.name);
  if (kind === "actions") return page("check-all", "idle", mark("not_checked", "No check has run yet"), "Check all now reads every public repository on this Mac, a few at a time.", `<section><h2>What happens</h2><p>Each repository answers once, worst first. You see the answers here as they come.</p><a class="btn primary" href="?state=running">Check all now</a></section>`);
  const done = r.repositories_checked, total = r.repositories_total;
  const tone = r.state === "failed" ? "leak" : r.state === "running" ? "run" : r.repositories_unreadable ? "warn" : "ok";
  const verdict = r.state === "running" ? mark("running", `${n(done)} of ${n(total)} done`) : r.state === "failed" ? mark("failed", `Stopped at ${n(done)} of ${n(total)}`) : r.repositories_unreadable ? mark("unreadable", `Done, ${n(r.repositories_unreadable)} not read`) : mark("clear", `Done, ${n(done)} of ${n(total)} checked`);
  const bar = `<div class="bar-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${(done / Math.max(total, 1)) * 100}%"></i></div>`;
  const rows = r.results.length ? r.results.map((x) => `<li><span class="mono">${esc(x.repository)}</span>${mark(x.state)}<span class="num">${esc(find(x.finds))}</span></li>`).join("") : names.map((nm, i) => `<li><span class="mono">${esc(nm)}</span>${mark(i < done ? "clear" : "not_checked", i < done ? "Done" : "Waiting")}</li>`).join("");
  page("check-all", tone, verdict, `Started ${esc(date(r.started_at))}.`, `${bar}<section><h2>As each repository answers</h2><ul class="fine">${rows}</ul></section><a class="btn ${r.state === "running" ? "" : "primary"}" href="?state=${r.state === "running" ? "done" : "running"}">${r.state === "running" ? "Stop check" : "Check again"}</a>`);
}
export async function menuBar() {
  const { st, repos, rep } = await loadMenu();
  const lk = st.leaking_now.state, open = st.totals.open_now, leaks = st.open_leaks ?? [];
  const un = repos.repositories.filter((r) => r.state === "unreadable").length;
  const item = rep?.state === "running" ? mark("running", `${n(rep.repositories_checked)}/${n(rep.repositories_total)}`) : lk === "yes" ? mark("leak_open", n(open)) : lk === "unknown" ? mark("not_checked", "None yet") : un ? mark("unreadable", n(un)) : mark("clear", n(open));
  const head = rep?.state === "running" ? mark("running", `${n(rep.repositories_checked)} of ${n(rep.repositories_total)} done`) : lk === "yes" ? mark("leak_open", `Fix ${n(open)} ${plural(open, "leak", "leaks")} now`) : lk === "unknown" ? mark("not_checked", "No answer yet") : un ? mark("unreadable", `${n(un)} not read`) : mark("clear", "Nothing is leaking");
  const step = leaks[0] && !rep ? `<p class="mono">${esc(leaks[0].repository)}</p><p><b>${esc(STEP(leaks[0].next_step))}</b></p>` : "";
  desktop(item, `<div class="sn-pop"><div class="sn-pv">${head}</div>${step}<a class="btn primary" href="../check-all/?state=before-first">Check all now</a></div>`);
}
