/* Atlas: the portfolio drawn as a map. One tile for each repository, wider when it has more finds; bars and segments carry the totals. Every number is a contract field. */
import { esc, W, mark, n, date, day, age, STATE, macFrame, desktop } from "../../tide/shared/app.js";
import { loadHome, loadRepos, loadRules, loadCheck, loadMenu } from "../data/load.js";

const NAV = [["home", "Home", "../home/"], ["repositories", "Repositories", "../repositories/"], ["rules", "Rules", "../rules/"]];
const APPEAR = STATE === "light" || STATE === "dark" ? `<span class="ap">Appearance: ${STATE === "dark" ? "Dark" : "Light"}</span>` : "";
const KIND = (k) => W.kind[k] ?? k;
const STEP = (s) => W.step[s] ?? s ?? "Not known";
const plural = (c, a, b) => (c === 1 ? a : b);
const kinds = (f) => f.by_kind.map((k) => `${KIND(k.kind)} ${n(k.count)}`).join(", ");
const ORDER = { leak_open: 0, unreadable: 1, not_checked: 2, clear: 3 };
const sorted = (l) => [...l].sort((a, b) => ORDER[a.state] - ORDER[b.state]);

function page(cur, title, key, body, open = 0) {
  const nav = NAV.map(([id, l, h]) => `<a href="${h}?state=${esc(STATE)}" ${id === cur ? 'aria-current="page"' : ""}>${l}${id === "home" && open ? `<span class="pip" aria-label="${open} open">${n(open)}</span>` : ""}</a>`).join("");
  document.getElementById("root").innerHTML = macFrame(`<div class="at"><aside class="at-rail"><nav aria-label="Sections">${nav}<a href="../check-all/?state=before-first" ${cur === "check-all" ? 'aria-current="page"' : ""}>Check all now</a></nav>${key}${APPEAR}</aside><main class="at-main"><h1>${title}</h1>${body}</main></div>`);
}
const KEY = `<div class="at-key" aria-label="How to read the map"><b>Key</b><span>${mark("leak_open", "Leak open")}</span><span>${mark("unreadable", "Not read")}</span><span>${mark("not_checked", "Not checked yet")}</span><span>${mark("clear", "Clear")}</span><span class="sub">A tile is wider when the repository has more finds.</span></div>`;
function tiles(list, big) {
  if (!list.length) return `<div class="empty">No repositories are watched yet.</div>`;
  const w = (r) => 1 + (r.finds.total ?? 0);
  return `<ul class="tiles ${big ? "big" : ""}">${sorted(list).map((r) => `<li class="tile ${r.state}" style="flex-grow:${w(r)}"><span class="mono nm">${esc(r.name)}</span>${mark(r.state)}<b class="num fnd">${r.finds.total == null ? "Not known" : n(r.finds.total)}</b><span class="sub">${r.finds.total == null ? "" : plural(r.finds.total, "find", "finds")}</span>${big ? `<span class="sub">${esc(r.finds.by_kind.length ? kinds(r.finds) : "None")}</span><span class="sub">${r.last_check.value ? esc(date(r.last_check.value)) : esc(W.why[r.last_check.unknown_reason])}</span>` : ""}</li>`).join("")}</ul>`;
}
const bars = (items, labelOf, valOf, max) => `<ul class="hb">${items.map((it) => `<li><span>${esc(labelOf(it))}</span><i style="--w:${(valOf(it) / Math.max(max, 1)) * 100}%"></i><b class="num">${n(valOf(it))}</b></li>`).join("")}</ul>`;
const prog = (p) => (p ? `<div class="segs" role="progressbar" aria-valuemin="0" aria-valuemax="${p.repositories_total}" aria-valuenow="${p.repositories_checked}" aria-label="Checked of total">${Array.from({ length: p.repositories_total }, (_, i) => `<i class="${i < p.repositories_checked ? "on" : ""}"></i>`).join("")}</div><p class="num">${n(p.repositories_checked)} of ${n(p.repositories_total)} repositories done</p>` : "");

export async function overview() {
  const { st, runs, repos, rules, prog: p } = await loadHome();
  const t = st.totals, lk = st.leaking_now.state;
  const fig = (l, v) => `<div class="fig"><b class="num">${n(v)}</b><span>${l}</span></div>`;
  const figs = `<div class="figs">${fig("Open now", t.open_now)}${fig("Repositories watched", repos.totals.repositories)}${fig("Runs", t.runs)}${fig("Leaks found", t.leaks_found)}${fig("Fixed", t.fixed)}</div>${t.runs == null ? `<p class="sub">${esc(W.why[t.unknown_reason] ?? "")}. Run Check all now to start the record.</p>` : `<p class="sub">Totals for ${esc(day(st.range.from))} to ${esc(day(st.range.to))}.</p>`}`;
  const list = [...runs.runs].sort((a, b) => a.started_at.localeCompare(b.started_at));
  const mx = Math.max(1, ...list.map((r) => r.finds.total ?? 0));
  const col = `<ul class="cols" aria-label="Finds in each run">${list.map((r) => `<li data-o="${r.outcome}"><b class="num">${r.finds.total == null ? "–" : n(r.finds.total)}</b><i style="height:${((r.finds.total ?? 0) / mx) * 100}%"></i><span>${esc(day(r.started_at))}</span></li>`).join("")}</ul><p class="sub">Column height is the finds in that run. ${n(runs.runs.length)} of ${n(runs.page.total)} runs shown.</p>`;
  const body = `${prog(p)}${figs}<section><h2>The map</h2>${tiles(repos.repositories)}</section><section><h2>Finds in each run</h2>${list.length ? col : `<div class="empty">No runs yet. Run Check all now to start the record.</div>`}</section><section><h2>What was found</h2>${t.by_kind.length ? bars(t.by_kind, (k) => KIND(k.kind), (k) => k.count, Math.max(...t.by_kind.map((k) => k.count))) : `<div class="empty">${t.leaks_found === 0 ? "Nothing was found in this range." : "No record yet."}</div>`}</section><p><a href="../rules/?state=${esc(STATE)}">${n(rules.checks.length)} checks in force</a></p>`;
  page("home", lk === "yes" ? mark("leak_open", `${n(t.open_now)} of ${n(repos.totals.repositories)} ${plural(t.open_now, "repository has", "repositories have")} a leak open`) : lk === "unknown" ? mark("not_checked", "No record yet") : mark("clear", "No leak is open"), KEY, body, t.open_now || 0);
}
export async function repositories() {
  const { st, repos, prog: p } = await loadRepos();
  const leaks = st.open_leaks ?? [];
  const open = repos.totals.by_state.find((s) => s.state === "leak_open")?.count ?? 0;
  const next = leaks.length ? `<section><h2>Open now, with the next step</h2><ul class="steps">${leaks.map((l) => `<li><span class="mono">${esc(l.repository)}</span><span>${esc(KIND(l.kind))}, open ${esc(age(l.age_ms))}</span><b>${esc(STEP(l.next_step))}</b></li>`).join("")}</ul></section>` : "";
  const un = repos.repositories.filter((r) => r.state === "unreadable");
  const warn = un.length ? `<p class="note">${mark("unreadable", `${n(un.length)} not read`)} <span class="mono">${esc(un.map((r) => r.name).join(", "))}</span>: ${esc(W.why.unreadable)}.</p>` : "";
  const bs = repos.totals.by_state;
  const stack = bs.length ? `<div class="stack" role="img" aria-label="Repositories by state">${bs.map((s) => `<i class="${s.state}" style="flex-grow:${s.count}"><b class="num">${n(s.count)}</b></i>`).join("")}</div><p class="sub">${bs.map((s) => `${W.state[s.state]} ${n(s.count)}`).join(" · ")}</p>` : "";
  page("repositories", `${n(repos.totals.repositories)} ${plural(repos.totals.repositories, "repository", "repositories")} on the map`, KEY, `${prog(p)}${stack}${warn}${next}<section><h2>Every repository</h2>${tiles(repos.repositories, true)}</section>`, open);
}
export async function rules() {
  const { rules: r, repos } = await loadRules();
  const pl = r.private_list, total = repos.repositories.length;
  const found = (id) => repos.repositories.filter((x) => x.finds.by_kind.some((k) => k.kind === id)).length;
  const lab = pl.state === "in_use" ? "Private list in use" : pl.state === "not_in_use" ? "Private list not in use" : "Private list not known";
  const list = r.checks.length ? `<ul class="rl">${r.checks.map((c) => `<li><div><b>${esc(KIND(c.id))}</b><div>${esc(c.text)}</div></div><div class="meter" aria-hidden="true"><i style="--w:${(found(c.id) / Math.max(total, 1)) * 100}%"></i></div><span class="num">${found(c.id) ? `In ${n(found(c.id))} of ${n(total)}` : "Found nowhere"}</span></li>`).join("")}</ul>` : `<div class="empty">No checks are listed.</div>`;
  page("rules", `${n(r.checks.length)} checks, each measured against ${n(total)} ${plural(total, "repository", "repositories")}`, "", `<p>${mark(pl.state === "in_use" ? "clear" : "unreadable", lab)}${pl.state === "unknown" ? ` ${esc(W.why[pl.unknown_reason] ?? "")}` : ""}. No private word is ever shown.</p>${list}`);
}
export async function checkAll() {
  const { report: r, repos, kind } = await loadCheck();
  if (kind === "actions") return page("check-all", mark("not_checked", "No check has run yet"), KEY, `<p>Check all now reads every public repository on this Mac, a few at a time. One segment fills for each repository.</p><a class="btn primary" href="?state=running">Check all now</a>`);
  const done = r.repositories_checked, total = r.repositories_total;
  const head = r.state === "running" ? mark("running", "Checking") : r.state === "failed" ? mark("failed", "The check stopped") : r.repositories_unreadable ? mark("unreadable", `Done, ${n(r.repositories_unreadable)} not read`) : mark("clear", "Done");
  const names = repos.repositories.map((x) => x.name);
  const list = r.results.length ? r.results.map((x) => ({ name: x.repository, state: x.state, finds: x.finds })) : names.map((nm, i) => ({ name: nm, state: i < done ? "clear" : "not_checked", finds: { total: null, by_kind: [] }, w: true }));
  const tl = `<ul class="tiles">${sorted(list).map((x) => `<li class="tile ${x.state}"><span class="mono nm">${esc(x.name)}</span>${mark(x.state, x.w ? (x.state === "clear" ? "Done" : "Waiting") : undefined)}${x.w ? "" : `<b class="num fnd">${x.finds.total == null ? "Not known" : n(x.finds.total)}</b><span class="sub">finds</span>`}</li>`).join("")}</ul>`;
  page("check-all", head, KEY, `${prog(r)}<p class="sub">Started ${esc(date(r.started_at))}.</p><section><h2>As each repository answers</h2>${tl}</section><a class="btn ${r.state === "running" ? "" : "primary"}" href="?state=${r.state === "running" ? "done" : "running"}">${r.state === "running" ? "Stop check" : "Check again"}</a>`);
}
export async function menuBar() {
  const { st, repos, rep } = await loadMenu();
  const lk = st.leaking_now.state, open = st.totals.open_now;
  const un = repos.repositories.filter((r) => r.state === "unreadable").length;
  const item = rep?.state === "running" ? mark("running", `${n(rep.repositories_checked)}/${n(rep.repositories_total)}`) : lk === "yes" ? mark("leak_open", n(open)) : lk === "unknown" ? mark("not_checked", "None yet") : un ? mark("unreadable", n(un)) : mark("clear", n(open));
  const head = rep?.state === "running" ? mark("running", "Checking") : lk === "yes" ? mark("leak_open", `${n(open)} ${plural(open, "leak", "leaks")} open now`) : lk === "unknown" ? mark("not_checked", "No record yet") : mark("clear", "All clear");
  const dots = `<div class="mini" aria-label="One square for each repository">${sorted(repos.repositories).map((r) => `<i class="${r.state}" title="${esc(r.name)}"></i>`).join("")}</div><p class="sub mono">${esc(sorted(repos.repositories).filter((r) => r.state !== "clear").map((r) => r.name).join(", "))}</p>`;
  desktop(item, `<div class="at-pop"><div class="pv">${head}</div>${rep?.state === "running" ? prog(rep) : dots}<a class="btn primary" href="../check-all/?state=before-first">Check all now</a></div>`);
}
