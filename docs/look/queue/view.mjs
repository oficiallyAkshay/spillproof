// Queue: what to do is the spine. Home is the work in order: each open leak under the step that clears it,
// then the checks laid out by day, then what is watched. Repositories and Rules answer the next question.
import { KIND, SCOPE, REPO_STATE, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, fmtDuration, unknownText, headline, openSplit, zoneLabel, dayList, dayId } from "../shared/data.mjs";
import { lastCheckAgo, sayHeadline, outcomeTag, repoTag, checkControl, shape, menuIcon, nextControl, hasUnread } from "../shared/parts.mjs";

export const name = "Queue";

const noRepos = (d) => d.repositories && d.repositories.totals.repositories === 0;
const said = (x) => x.state === "not_checked" || x.state === "unreadable";
const plural = (n, one, many) => (n === 1 ? one : many);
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

// The work: every open leak, and every repository that was not read, under the step that clears it.
function work(d) {
  const open = d.status.open_leaks;
  const { unconfirmed } = openSplit(d);
  const items = open.map((l) => ({ step: unconfirmed.includes(l) ? "grant_read_access" : l.next_step, l, un: unconfirmed.includes(l) }));
  const named = new Set(open.map((l) => l.repository));
  const unread = d.repositories ? d.repositories.repositories.filter((x) => said(x) && !named.has(x.name)) : [];
  for (const x of unread) items.push({ step: "grant_read_access", repo: x });
  if (!items.length) return "";
  const steps = [...new Set(items.map((i) => i.step))];
  const groups = steps.map((st) => {
    const rows = items.filter((i) => i.step === st).map((i) => {
      if (i.l) return `<li class="q-item${i.un ? " unconf" : ""}"><button class="link" data-repo="${esc(i.l.repository)}">${esc(i.l.repository)}</button><span class="q-what">${esc(KIND[i.l.kind])}, open <span class="num">${esc(fmtAge(i.l.age_ms))}</span>${i.un ? ` <span class="quiet">Not confirmed: the last check could not read it.</span>` : ""}</span></li>`;
      const r = i.repo;
      return `<li class="q-item"><button class="link" data-repo="${esc(r.name)}">${esc(r.name)}</button><span class="q-what quiet">${esc(REPO_STATE[r.state])}</span></li>`;
    }).join("");
    return `<section class="q-group"><div class="q-step">${nextControl(st)}</div><ul class="q-items">${rows}</ul></section>`;
  }).join("");
  return `<section class="q-block"><h2>To do</h2>${groups}</section>`;
}

function watched(d) {
  const r = d.repositories;
  if (!r || !r.repositories.length) return "";
  const rows = r.repositories.map((x) => `<li><button class="link" data-repo="${esc(x.name)}">${esc(x.name)}</button>${repoTag(x.state)}</li>`).join("");
  return `<section class="q-block"><h2>Watched</h2><ul class="q-watch">${rows}</ul></section>`;
}

// The checks by day: every day of the range is a column; each check is one mark in its day.
function days(d, ui = {}) {
  const runs = d.runs.runs.filter((r) => !(ui.stopped && r.outcome === "running"));
  if (!runs.length) return `<section class="q-block"><h2>Checks by day</h2><p class="quiet">No checks yet. Check all now runs the first one.</p></section>`;
  // The days of the range the figures count come first, so a week with one check shows its idle days as idle.
  const list = dayList([...runs.map((r) => r.started_at), ...(d.status ? [d.status.range.from, d.status.range.to] : [])]);
  const by = new Map(list.map((day) => [dayId(day), []]));
  for (const r of runs.slice().reverse()) by.get(dayId(r.started_at)).push(r);
  const mark = (r) => {
    const n = r.finds.total;
    const t = `${fmtDay(r.started_at)} ${fmtClock(r.started_at)}. ${OUT[r.outcome] || "Unknown"}${n == null ? "" : ", " + n + " " + plural(n, "find", "finds")}. ${SCOPE[r.scope]}${r.duration_ms.value != null ? ". Took " + fmtDuration(r.duration_ms.value) : ""}`;
    const what = n != null ? `<b class="num">${n}</b> <span class="quiet">${plural(n, "find", "finds")}</span>` : `<span class="quiet">${esc(r.outcome === "running" ? "Checking now" : unknownText(r.finds.unknown_reason))}</span>`;
    return `<li class="q-mark ${r.outcome}" tabindex="0" title="${esc(t)}" aria-label="${esc(t)}"><span class="q-clock num">${esc(fmtClock(r.started_at))}</span>${outcomeTag(r.outcome)}<span class="q-n">${what}</span></li>`;
  };
  const cols = list.map((day) => {
    const rs = by.get(dayId(day));
    return `<li class="q-day${rs.length ? "" : " idle"}"><span class="q-date num">${esc(fmtDay(day))}</span>${rs.length ? `<ul class="q-marks">${rs.map(mark).join("")}</ul>` : `<span class="q-none quiet">No check</span>`}</li>`;
  }).join("");
  const all = Math.max(d.runs.page.total, d.status && d.status.totals.unknown_reason == null ? d.status.totals.runs : 0);
  const cut = all > runs.length ? `<p class="quiet q-cover">Newest <span class="num">${runs.length}</span> of <span class="num">${all}</span> checks.</p>` : "";
  return `<section class="q-block"><h2>Checks by day <span class="quiet zone">Times in ${esc(zoneLabel(runs[0].started_at))}</span></h2><ol class="q-days" aria-label="Checks, one column for each day">${cols}</ol>${cut}</section>`;
}

function facts(d) {
  const st = d.status, t = st.totals, ok = t.unknown_reason == null;
  return `<p class="q-facts">${d.repositories ? `<span><b class="num">${d.repositories.totals.repositories}</b> ${plural(d.repositories.totals.repositories, "repository", "repositories")} watched</span>` : ""}${ok ? `<span><b class="num">${t.runs}</b> ${plural(t.runs, "check", "checks")}</span><span><b class="num">${t.leaks_found}</b> ${plural(t.leaks_found, "leak", "leaks")} found</span>` : `<span class="quiet">${esc(unknownText(t.unknown_reason))}</span>`}<span class="quiet">${esc(fmtRange(st.range))}</span></p>`;
}
function reportLine(d) {
  const r = d.report;
  if (!r || r.state === "running" || r.repositories_total === 0) return "";
  const found = r.totals.total == null ? "" : r.totals.total > 0 ? ` It found <span class="num">${r.totals.total}</span> ${plural(r.totals.total, "leak", "leaks")}.` : r.repositories_unreadable ? "" : " It found nothing.";
  return `<p class="quiet q-report">${r.state === "failed" ? "The last check failed" : "Last check"} ${lastCheckAgo(d)}.${found}</p>`;
}

function home(d, ui) {
  const st = d.status;
  if (d.error && !st) return `<div class="q-page">${lead(d)}${offlineNote(d)}</div>`;
  if (!st || !["yes", "no"].includes(st.leaking_now.state)) {
    const first = !st || (st.leaking_now.unknown_reason || "no_record") === "no_record";
    return `<div class="q-page">${lead(d)}${first ? `<p class="q-big">Check all now writes the first record.</p>` : ""}</div>`;
  }
  if (noRepos(d)) return `<div class="q-page">${lead(d)}<p class="q-big">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const clear = !st.open_leaks.length && headline(d).tone === "clear";
  return `<div class="q-page">${lead(d)}${facts(d)}${work(d)}${clear ? `<p class="quiet q-nothing">Nothing to do.</p>` : ""}${days(d, ui)}${reportLine(d)}${watched(d)}</div>`;
}

// Repositories: each repository is a card with its own state, its finds and its step.
function repos(d, ui) {
  const r = d.repositories;
  if (!r && d.error) return `<div class="q-page">${lead(d)}${offlineNote(d)}</div>`;
  if (!r || !r.repositories.length) return `<div class="q-page"><h1 class="q-lead empty"><span class="lead-icon">${shape("mute")}</span><span>Nothing is watched yet</span></h1><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const rep = d.report && d.report.state !== "running" ? d.report : null;
  const inLast = (x) => rep && x.last_check.value && new Date(x.last_check.value) >= new Date(rep.started_at);
  const openBy = new Map(((d.status && d.status.open_leaks) || []).map((l) => [l.repository, l]));
  const cards = r.repositories.map((x) => {
    const l = openBy.get(x.name);
    const when = said(x) && !x.last_check.value ? "" : inLast(x) ? "In the last check" : x.last_check.value ? fmtAgo(d.status ? d.status.generated_at : x.last_check.value, x.last_check.value) : unknownText(x.last_check.unknown_reason);
    const finds = x.finds.total == null ? (said(x) ? "" : `<span class="quiet">${esc(unknownText(x.finds.unknown_reason))}</span>`) : x.finds.total === 0 ? `<span class="quiet">No finds</span>` : x.finds.by_kind.map((k) => `${esc(KIND[k.kind])} <span class="num">${k.count}</span>`).join(", ");
    const step = l ? nextControl(said(x) ? "grant_read_access" : l.next_step) : x.state === "unreadable" ? `<span class="quiet">Give Spillproof read access, then check again.</span>` : "";
    const open = l ? `<span>${esc(KIND[l.kind])}, open <span class="num">${esc(fmtAge(l.age_ms))}</span>${said(x) ? ` <span class="quiet">Not confirmed</span>` : ""}</span>` : "";
    return `<li class="q-repo${x.name === ui.repo ? " sel" : ""}" ${x.name === ui.repo ? 'data-sel aria-current="true"' : ""}><div class="q-rh"><b>${esc(x.name)}</b>${repoTag(x.state)}<span class="quiet num q-when">${esc(when)}</span></div><div class="q-rb">${open}<span>${finds}</span></div>${step ? `<div class="q-rs">${step}</div>` : ""}</li>`;
  }).join("");
  const sum = r.totals.by_state.map((s) => `<span class="num">${s.count}</span> ${esc(({ clear: "clear", leak_open: "with a leak", not_checked: "not checked yet", unreadable: "not readable" })[s.state] || "unknown")}`).join(" · ");
  return `<div class="q-page"><h1 class="q-lead plain">Repositories</h1><p class="quiet">${sum}</p><ul class="q-repos">${cards}</ul></div>`;
}

function rules(d) {
  const found = new Map((d.status && d.status.totals.by_kind || []).map((k) => [k.kind, k.count]));
  const known = d.status && d.status.totals.unknown_reason == null;
  const never = known && d.status.totals.runs === 0;
  const items = d.rules.checks.map((c) => `<li class="q-rule"><div><b>${esc(KIND[c.id])}</b><div class="quiet">${esc(c.text)}</div></div><div class="q-rn">${!known ? "" : never ? `<span class="quiet">Not checked yet</span>` : found.has(c.id) ? `<span class="num">${found.get(c.id)}</span> found` : `<span class="quiet">None found</span>`}</div></li>`).join("");
  const pl = d.rules.private_list;
  const plText = pl.state === "in_use" ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use. Private words and names are not checked." : `Private list: ${unknownText(pl.unknown_reason).toLowerCase()}.`;
  const readNote = known && hasUnread(d) ? " Counts are for the repositories read." : "";
  return `<div class="q-page"><h1 class="q-lead plain">Rules</h1><p class="quiet">${esc(plText)}${readNote}${known ? "" : ` Found counts: ${esc(unknownText(d.status ? d.status.totals.unknown_reason : "engine_unavailable")).toLowerCase()}.`}</p><ul class="q-rules">${items}</ul></div>`;
}

export function window(d, ui) {
  const tab = (id, label) => `<button data-go="${id}" ${ui.view === id ? 'aria-current="page"' : ""}>${label}</button>`;
  const body = ui.view === "repos" ? repos(d, ui) : ui.view === "rules" ? rules(d) : home(d, ui);
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span>
      <nav class="seg" aria-label="Views">${tab("home", "Home")}${tab("repos", "Repositories")}${tab("rules", "Rules")}</nav>
      <span class="spacer"></span><span class="check">${checkControl(d, ui)}</span></header>
    <main class="body scroll">${body}</main>`;
}

export function menuPanel(d, ui) {
  const s = say(d);
  const open = d.status ? d.status.open_leaks : [];
  const list = open.map((l) => `<li><button class="mp-row" data-repo="${esc(l.repository)}"><span>${esc(l.repository)}</span><span class="quiet">${esc(KIND[l.kind])}, ${esc(fmtAge(l.age_ms))}</span></button></li>`).join("");
  const ago = noRepos(d) ? "" : lastCheckAgo(d);
  return `<div class="mp"><div class="mp-head ${s.tone}"><span class="lead-icon">${menuIcon(d, ui)}</span><b>${esc(s.text)}</b></div>
    ${offlineNote(d)}${list ? `<ul class="mp-list">${list}</ul>` : ""}
    ${ago ? `<p class="quiet mp-last">Last check ${ago}</p>` : ""}
    <div class="mp-actions">${noRepos(d) ? `<span class="quiet">Put the pre-push hook in a repository.</span>` : checkControl(d, ui)}<button class="btn" data-menu>Close</button></div></div>`;
}
