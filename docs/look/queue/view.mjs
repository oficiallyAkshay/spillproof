// Queue: what to do is the spine. Home is the work in order: each open leak under the step that clears it,
// then the checks laid out by day, then what is watched. Repositories and Rules answer the next question.
import { KIND, NEXT_STEP, SCOPE, REPO_STATE, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, fmtDuration, unknownText, headline, openSplit, zoneLabel, dayList, dayId } from "../shared/data.mjs";
import { lastCheckAgo, sayHeadline, outcomeTag, repoTag, checkControl, shape, menuIcon, nextControl, hasUnread } from "../shared/parts.mjs";

export const name = "Queue";

const noRepos = (d) => d.repositories && d.repositories.totals.repositories === 0;
const said = (x) => x.state === "not_checked" || x.state === "unreadable";
const plural = (n, one, many) => (n === 1 ? one : many);
// The step that clears a repository that was not confirmed: read access when it could not be read, a new check when it was never checked.
const stateOf = (d, name) => { const r = d.repositories && d.repositories.repositories.find((x) => x.name === name); return r ? r.state : null; };
const stepFor = (d, l) => (stateOf(d, l.repository) === "not_checked" ? "rerun_check" : openSplit(d).unconfirmed.includes(l) ? "grant_read_access" : l.next_step);
// The last-check sentence is printed only when the loaded checks hold that check; a report of a check the list does not hold would give two times for one thing.
const reportHeld = (d) => !!(d.report && d.runs && d.runs.runs.some((r) => r.started_at === d.report.started_at));
const OUT = { clear: "Clear", leaks_found: "Leaks found", failed: "Failed", stopped: "Stopped", running: "Checking" };

function say(d) {
  const h = headline(d);
  return h.tone === "leak" && h.open == null ? { tone: "leak", text: "Leaks are open" } : sayHeadline(d);
}
function lead(d) {
  const s = say(d);
  const icon = { leak: shape("leak"), clear: shape("ok"), partial: shape("warn"), unknown: shape("mute"), empty: shape("mute") }[s.tone];
  return `<h1 class="q-lead ${s.tone}"><span class="lead-icon">${icon}</span><span>${esc(s.text)}</span></h1>`;
}
const offlineNote = (d) => (d.error ? `<p class="note warn" role="alert">${esc(d.error.error.next_step)}</p>` : "");

// The board: one column for each step that clears a problem, and one for what is clear.
// Every repository is in exactly one column.
function board(d) {
  const open = d.status.open_leaks;
  const { unconfirmed } = openSplit(d);
  const cols = new Map();
  const put = (step, html) => { if (!cols.has(step)) cols.set(step, []); cols.get(step).push(html); };
  const named = new Set();
  for (const l of open) {
    named.add(l.repository);
    const un = unconfirmed.includes(l);
    put(stepFor(d, l), `<li class="q-card${un ? " unconf" : ""}"><button class="link" data-repo="${esc(l.repository)}">${esc(l.repository)}</button><span>${esc(KIND[l.kind])}, open <span class="num">${esc(fmtAge(l.age_ms))}</span></span>${un ? `<span class="quiet">Not confirmed: the last check could not read it.</span>` : ""}</li>`);
  }
  const reps = d.repositories ? d.repositories.repositories : [];
  const clear = [];
  for (const x of reps) {
    if (named.has(x.name)) continue;
    if (said(x)) put(x.state === "not_checked" ? "rerun_check" : "grant_read_access", `<li class="q-card"><button class="link" data-repo="${esc(x.name)}">${esc(x.name)}</button><span class="quiet">${esc(REPO_STATE[x.state])}</span></li>`);
    else clear.push(`<li class="q-card"><button class="link" data-repo="${esc(x.name)}">${esc(x.name)}</button><span class="quiet">${esc(REPO_STATE[x.state])}</span></li>`);
  }
  const todo = [...cols.entries()].map(([st, rows]) => `<section class="q-col todo"><div class="q-ch">${nextControl(st)}</div><ul class="q-cards">${rows.join("")}</ul></section>`).join("");
  const ok = clear.length ? `<section class="q-col ok"><div class="q-ch"><span class="q-okh">${shape("ok")}Clear</span></div><ul class="q-cards">${clear.join("")}</ul></section>` : "";
  return `<section class="q-block"><h2>Repositories by what they need</h2><div class="q-board">${todo}${ok}</div></section>`;
}

// The last checks as one sequence, oldest to newest, joined by a line. Only checks the page holds are drawn.
function runs(d, ui = {}) {
  const list = d.runs.runs.filter((r) => !(ui.stopped && r.outcome === "running")).slice().reverse();
  if (!list.length) return `<section class="q-block"><h2>Checks</h2><p class="quiet">No checks yet. Check all now runs the first one.</p></section>`;
  const mark = (r) => {
    const n = r.finds.total;
    const t = `${fmtDay(r.started_at)} ${fmtClock(r.started_at)}. ${OUT[r.outcome] || "Unknown"}${n == null ? "" : ", " + n + " " + plural(n, "find", "finds")}. ${SCOPE[r.scope]}${r.duration_ms.value != null ? ". Took " + fmtDuration(r.duration_ms.value) : ""}`;
    const what = n != null ? `<b class="num">${n}</b> <span class="quiet">${plural(n, "find", "finds")}</span>` : `<span class="quiet">${esc(r.outcome === "running" ? "Checking now" : unknownText(r.finds.unknown_reason))}</span>`;
    const un = d.report && d.report.state !== "running" && d.report.started_at === r.started_at ? d.report.repositories_unreadable : 0;
    const what2 = what + (un ? ` <span class="quiet">${un} not read</span>` : "");
    return `<li class="q-step-run ${r.outcome}" tabindex="0" title="${esc(t)}" aria-label="${esc(t)}"><span class="q-dot"></span><span class="q-when2 num">${esc(fmtDay(r.started_at))}, ${esc(fmtClock(r.started_at))}</span>${outcomeTag(r.outcome)}<span class="q-n">${what2}</span><span class="quiet q-scope">${esc(SCOPE[r.scope])}</span></li>`;
  };
  const all = Math.max(d.runs.page.total, d.status && d.status.totals.unknown_reason == null ? d.status.totals.runs : 0);
  const cut = all > list.length ? `Newest <span class="num">${list.length}</span> of <span class="num">${all}</span> checks, oldest first.` : `All <span class="num">${list.length}</span> ${plural(list.length, "check", "checks")}, oldest first.`;
  return `<section class="q-block"><h2>Checks <span class="quiet zone">Times in ${esc(zoneLabel(list[0].started_at))}</span></h2><ol class="q-run" aria-label="Checks in order">${list.map(mark).join("")}</ol><p class="quiet q-cover">${cut}</p></section>`;
}

function facts(d) {
  const st = d.status, t = st.totals, ok = t.unknown_reason == null;
  return `<p class="q-facts">${d.repositories ? `<span><b class="num">${d.repositories.totals.repositories}</b> ${plural(d.repositories.totals.repositories, "repository", "repositories")} watched</span>` : ""}${ok ? `<span><b class="num">${t.runs}</b> ${plural(t.runs, "check", "checks")}</span><span><b class="num">${t.leaks_found}</b> ${plural(t.leaks_found, "leak", "leaks")} found</span>` : `<span class="quiet">${esc(unknownText(t.unknown_reason))}</span>`}<span class="quiet">${esc(fmtRange(st.range))}</span></p>`;
}
function reportLine(d) {
  const r = d.report;
  if (!r || r.state === "running" || r.repositories_total === 0 || !reportHeld(d)) return "";
  const found = r.totals.total == null ? "" : r.totals.total > 0 ? ` It found <span class="num">${r.totals.total}</span> ${plural(r.totals.total, "leak", "leaks")}.` : r.repositories_unreadable ? "" : " It found nothing.";
  return `<p class="quiet q-report">${r.state === "failed" ? "The last check failed" : "Last check"} ${lastCheckAgo(d)}.${found}</p>`;
}

function home(d, ui) {
  const st = d.status;
  if (d.error && !st) return `<div class="q-page">${lead(d)}${offlineNote(d)}</div>`;
  if (!st || !["yes", "no"].includes(st.leaking_now.state)) {
    const first = !st || (st.leaking_now.unknown_reason || "no_record") === "no_record";
    return `<div class="q-page">${lead(d)}${first ? `<p class="q-big">Check all now writes the first record.</p>` : ""}${d.repositories && d.repositories.repositories.length ? `<section class="q-block"><h2>Watched</h2><ul class="q-watch">${d.repositories.repositories.map((x) => `<li><button class="link" data-repo="${esc(x.name)}">${esc(x.name)}</button>${repoTag(x.state)}</li>`).join("")}</ul></section>` : ""}</div>`;
  }
  if (noRepos(d)) return `<div class="q-page">${lead(d)}<p class="q-big">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const clear = !st.open_leaks.length && headline(d).tone === "clear";
  return `<div class="q-page">${lead(d)}${facts(d)}${board(d)}${runs(d, ui)}${reportLine(d)}</div>`;
}

// Repositories: grouped by state, one sentence for each repository that says what happened and what to do.
function repos(d, ui) {
  const r = d.repositories;
  if (!r && d.error) return `<div class="q-page">${lead(d)}${offlineNote(d)}</div>`;
  if (!r || !r.repositories.length) return `<div class="q-page"><h1 class="q-lead empty"><span class="lead-icon">${shape("mute")}</span><span>Nothing is watched yet</span></h1><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const rep = d.report && d.report.state !== "running" ? d.report : null;
  const inLast = (x) => rep && x.last_check.value && new Date(x.last_check.value) >= new Date(rep.started_at);
  const openBy = new Map(((d.status && d.status.open_leaks) || []).map((l) => [l.repository, l]));
  const row = (x) => {
    const l = openBy.get(x.name);
    const when = said(x) && !x.last_check.value ? "" : inLast(x) ? "In the last check" : x.last_check.value ? "Checked " + fmtAgo(d.status ? d.status.generated_at : x.last_check.value, x.last_check.value) : unknownText(x.last_check.unknown_reason);
    const finds = x.finds.total == null ? (said(x) ? "" : esc(unknownText(x.finds.unknown_reason))) : x.finds.total === 0 ? "No finds" : x.finds.by_kind.map((k) => `${esc(KIND[k.kind])} <span class="num">${k.count}</span>`).join(", ");
    const step = l ? nextControl(stepFor(d, l)) : x.state === "not_checked" ? nextControl("rerun_check") : x.state === "unreadable" ? `<span class="quiet">Give Spillproof read access, then check again.</span>` : "";
    const open = l ? `${esc(KIND[l.kind])}, open <span class="num">${esc(fmtAge(l.age_ms))}</span>${said(x) ? " (not confirmed)" : ""}` : "";
    const sel = x.name === ui.repo;
    return `<li class="q-rr${sel ? " sel" : ""}" ${sel ? 'data-sel aria-current="true"' : ""}><b>${esc(x.name)}</b><span class="q-rt">${[open, finds, when].filter(Boolean).map((t) => `<span>${t}</span>`).join("")}</span>${step ? `<span class="q-ra">${step}</span>` : ""}</li>`;
  };
  const order = ["leak_open", "unreadable", "not_checked", "clear"];
  const groups = order.map((st) => ({ st, list: r.repositories.filter((x) => x.state === st) })).concat([{ st: "other", list: r.repositories.filter((x) => !order.includes(x.state)) }]).filter((g) => g.list.length)
    .map((g) => `<section class="q-rg"><h2>${g.st === "other" ? `<span class="tag mute">${esc(REPO_STATE.odd)}</span>` : repoTag(g.st)}</h2><ul class="q-rrs">${g.list.map(row).join("")}</ul></section>`).join("");
  return `<div class="q-page"><h1 class="q-lead plain">Repositories</h1>${groups}</div>`;
}

// Rules: what Spillproof looks for, as a grid of plain sentences; the count it found sits on its card.
function rules(d) {
  const found = new Map((d.status && d.status.totals.by_kind || []).map((k) => [k.kind, k.count]));
  const known = d.status && d.status.totals.unknown_reason == null;
  const never = known && d.status.totals.runs === 0;
  const items = d.rules.checks.map((c) => `<li class="q-look"><div class="q-lh"><b>${esc(KIND[c.id])}</b>${!known ? "" : never ? `<span class="quiet">Not checked yet</span>` : found.has(c.id) ? `<span class="tag leak"><span class="num">${found.get(c.id)}</span> found</span>` : `<span class="quiet">None found</span>`}</div><p class="quiet">${esc(c.text)}</p></li>`).join("");
  const pl = d.rules.private_list;
  const plText = pl.state === "in_use" ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use. Private words and names are not checked." : `Private list: ${unknownText(pl.unknown_reason).toLowerCase()}.`;
  const readNote = known && hasUnread(d) ? " Counts are for the repositories read." : "";
  return `<div class="q-page wide"><h1 class="q-lead plain">What Spillproof looks for</h1><ul class="q-looks">${items}</ul><p class="q-pl ${pl.state === "in_use" ? "" : "quiet"}">${esc(plText)}${readNote}${known ? "" : ` Found counts: ${esc(unknownText(d.status ? d.status.totals.unknown_reason : "engine_unavailable")).toLowerCase()}.`}</p></div>`;
}

export function window(d, ui) {
  const tab = (id, label) => `<button data-go="${id}" ${ui.view === id ? 'aria-current="page"' : ""}>${label}</button>`;
  const body = ui.view === "repos" ? repos(d, ui) : ui.view === "rules" ? rules(d) : home(d, ui);
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span>
      <nav class="seg" aria-label="Views">${tab("home", "Home")}${tab("repos", "Repositories")}${tab("rules", "Rules")}</nav>
      <span class="spacer"></span><span class="check">${checkControl(d, ui)}</span></header>
    <main class="body scroll">${body}</main>`;
}

// The menu bar panel: the one thing to do next, then the action. Nothing else.
export function menuPanel(d, ui) {
  const s = say(d);
  const open = d.status ? d.status.open_leaks : [];
  const first = open[0];
  const more = open.length > 1 ? open.slice(1).map((l) => `<li>${esc(l.repository)}, ${esc(KIND[l.kind])}</li>`).join("") : "";
  const next = first ? `<div class="mp-next"><span class="quiet">Do next</span><b>${esc(NEXT_STEP[stepFor(d, first)])}</b><span>${esc(first.repository)}, ${esc(KIND[first.kind])}, open <span class="num">${esc(fmtAge(first.age_ms))}</span></span>${more ? `<ul class="mp-more">${more}</ul>` : ""}</div>` : "";
  const ago = noRepos(d) || !reportHeld(d) ? "" : lastCheckAgo(d);
  return `<div class="mp"><div class="mp-head ${s.tone}"><span class="lead-icon">${menuIcon(d, ui)}</span><b>${esc(s.text)}</b></div>
    ${offlineNote(d)}${next}
    ${ago ? `<p class="quiet mp-last">Last check ${ago}</p>` : ""}
    <div class="mp-actions">${noRepos(d) ? `<span class="quiet">Put the pre-push hook in a repository.</span>` : checkControl(d, ui)}<button class="btn" data-go="home" data-menu>Open Spillproof</button></div></div>`;
}
