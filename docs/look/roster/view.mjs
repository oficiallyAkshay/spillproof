// Roster: the repositories are the spine. Home holds the checks and what is open; Repositories lists them with an inspector.
import { KIND, NEXT_STEP, SCOPE, OUTCOME, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, unknownText, openLeaksOf, firstToLook, zoneLabel, fmtDuration, dayList, dayId } from "../shared/data.mjs";
import { statusPill, sayHeadline, outcomeTag, repoTag, checkControl, shape, errorBanner, nextControl, noneWord } from "../shared/parts.mjs";

export const name = "Roster";

const unk = (r) => `<span class="quiet">${esc(unknownText(r))}</span>`;
// Short words for the scope in the table, so a row stays on one line.
const SCOPE_SHORT = { full_check: "All", one_repository: "One", push_screen: "Push" };
// "3 AM" when the minutes are 00; the formatter makes the clock, this only drops ":00".
const clockShort = (iso) => fmtClock(iso).replace(/:00(?=\s)/, "");

// One age for one check everywhere: the repositories read last_check (the start), so Home also
// counts from the start of the check. The finish time sits in the tooltip.
function lastCheckAgo(d) {
  const r = d.report;
  if (!r || r.state === "running" || !d.status) return "";
  const fin = r.finished_at.value ? `Started ${fmtDay(r.started_at)}, ${fmtClock(r.started_at)}. Finished ${fmtClock(r.finished_at.value)}` : `Started ${fmtDay(r.started_at)}, ${fmtClock(r.started_at)}`;
  return `<time title="${esc(fin)}">${esc(fmtAgo(d.status.generated_at, r.started_at))}</time>`;
}
function reportLine(d) {
  const r = d.report;
  if (!r || r.state === "running" || r.repositories_total === 0) return "";
  const notYet = (d.repositories ? d.repositories.repositories : []).filter((x) => x.state === "not_checked").length;
  const checked = notYet && r.repositories_checked === r.repositories_total ? `every repository is counted, but <span class="num">${notYet}</span> still reads Not checked yet` : `<span class="num">${r.repositories_checked}</span> of <span class="num">${r.repositories_total}</span> repositories checked`;
  const unread = r.repositories_unreadable ? `, <span class="num">${r.repositories_unreadable}</span> of them not readable` : "";
  const found = r.totals.total == null ? "" : r.totals.total > 0 ? `, <span class="num">${r.totals.total}</span> ${r.totals.total === 1 ? "leak" : "leaks"} found` : r.repositories_unreadable ? "" : ", nothing found";
  return `<p class="report quiet">${r.state === "failed" ? "Last check failed" : "Last check"} ${lastCheckAgo(d)}: ${checked}${unread}${found}.</p>`;
}

const reposText = (r) => r.repositories_checked.value == null ? unknownText(r.repositories_checked.unknown_reason) : `${r.repositories_checked.value} ${r.repositories_checked.value === 1 ? "repository" : "repositories"}`;

function strip(d) {
  const runs = d.runs.runs.slice().reverse();
  const max = Math.max(1, ...runs.map((r) => r.finds.total || 0));
  const days = dayList([...runs.map((r) => r.started_at), ...(d.status ? [d.status.range.from, d.status.range.to] : [])]);
  const cut = d.runs.page.total > d.runs.page.size;
  const first = dayId(runs[0].started_at);
  const groups = [];
  for (const day of days) {
    const here = runs.filter((r) => dayId(r.started_at) === dayId(day));
    const older = cut && !here.length && dayId(day) < first;
    const last = groups[groups.length - 1];
    if (!here.length && last && !last.here.length && last.older === older) last.to = day;
    else groups.push({ from: day, to: day, here, older });
  }
  const slots = groups.map((g) => {
    const here = g.here, older = g.older;
    const label = g.from === g.to ? fmtDay(g.from) : `${fmtDay(g.from)} to ${fmtDay(g.to)}`;
    // A busy day drops the number above each bar; the count stays in the tooltip.
    const showNum = here.length <= 3;
    const bars = here.map((r) => {
      const known = r.finds.total != null;
      const tip = `${fmtDay(r.started_at)} ${fmtClock(r.started_at)}. ${OUTCOME[r.outcome]}. ${SCOPE[r.scope]}, ${reposText(r)}. ${known ? `${r.finds.total} found` : unknownText(r.finds.unknown_reason)}${r.duration_ms.value != null ? `. Took ${fmtDuration(r.duration_ms.value)}` : ""}`;
      const h = known ? (r.finds.total === 0 ? 2 : Math.max(8, Math.round((r.finds.total / max) * 100))) : 0;
      return `<li tabindex="0" title="${esc(tip)}" aria-label="${esc(tip)}"><span class="sv">${known && showNum ? `<span class="num">${r.finds.total}</span>` : ""}</span><span class="sbw">${known ? `<i class="sb ${r.finds.total ? "leak" : ""}" style="height:${h}%"></i>` : `<i class="sb unk"></i>`}</span><span class="so">${shape(({ failed: "fail", stopped: "stop", running: "run", clear: "ok", leaks_found: "leak" })[r.outcome] || "mute")}</span></li>`;
    }).join("");
    return `<li class="ds ${here.length ? "" : older ? "idle older" : "idle"}" ${older ? 'title="Older checks are not loaded" aria-label="Older checks are not loaded"' : ""}><ol class="dbars">${bars}</ol><span class="dl num">${esc(label)}${older ? `<span class="dl2">not loaded</span>` : ""}</span></li>`;
  }).join("");
  const cov = cut ? `<p class="quiet cover"><span class="num">${d.runs.page.size}</span> of <span class="num">${d.runs.page.total}</span> checks on record. Older ones are not loaded.</p>` : "";
  return `${cov}<div class="strip-wrap"><ol class="strip${runs.length < 3 ? " few" : ""}" aria-label="Leaks found by each check, one slot for each day, oldest first">${slots}</ol></div>`;
}

// Home draws the checks once, as the chart. The same checks as a table sit behind "All checks".
function history(d) {
  const runs = d.runs.runs;
  if (!runs.length) return `<p class="empty-note">No checks yet. Check all now runs the first one.</p>`;
  const rows = runs.map((r) => `<tr>
      <td class="num">${esc(fmtDay(r.started_at))} <span class="quiet">${esc(clockShort(r.started_at))}</span></td>
      <td>${outcomeTag(r.outcome)}</td><td class="quiet hide-s" title="${esc(SCOPE[r.scope] || r.scope)}">${esc(SCOPE_SHORT[r.scope] || SCOPE[r.scope] || r.scope)}</td>
      <td class="num hide-s">${r.repositories_checked.value == null ? unk(r.repositories_checked.unknown_reason) : r.repositories_checked.value}</td>
      <td class="num">${r.finds.total == null ? "<span class=\"quiet\">Unknown</span>" : r.finds.total}</td></tr>`).join("");
  return `${strip(d)}<details class="all-checks"><summary>All checks</summary><table class="tbl"><thead><tr><th>Checked <span class="zone">(${esc(zoneLabel(runs[0].started_at))})</span></th><th>Result</th><th class="hide-s">Scope</th><th class="hide-s">Repos</th><th>Found</th></tr></thead><tbody>${rows}</tbody></table></details>`;
}

function openCards(d) {
  const open = d.status.open_leaks;
  if (!open.length) return "";
  return `<section class="sec"><h2>Open now</h2>${open.map((l) => `<div class="lrow col"><span><button class="link" data-repo="${esc(l.repository)}" title="${esc(l.repository)}">${esc(l.repository)}</button> <span class="quiet">${esc(KIND[l.kind])} · open <span class="num">${esc(fmtAge(l.age_ms))}</span></span></span><span class="act">${nextControl(l.next_step)}</span></div>`).join("")}</section>`;
}

function needsLook(d) {
  const reps = (d.repositories ? d.repositories.repositories : []).filter((r) => r.state === "unreadable" || r.state === "not_checked");
  if (!reps.length) return "";
  return `<section class="sec"><h2>Needs a look</h2>${reps.map((r) => `<div class="look-row"><button class="link" data-repo="${esc(r.name)}">${esc(r.name)}</button>${repoTag(r.state)}${r.state === "unreadable" ? nextControl("grant_read_access") : `<span class="quiet">Check all now includes it.</span>`}</div>`).join("")}</section>`;
}

function home(d) {
  const st = d.status;
  if (!st && d.error) return `<div class="pane">${errorBanner(d)}</div>`;
  const known = st && ["yes", "no"].includes(st.leaking_now.state);
  const sh = sayHeadline(d), h1 = `<h1 class="say ${sh.tone}">${esc(sh.text)}</h1>`;
  const t = known ? st.totals : null;
  const none = d.repositories && d.repositories.totals.repositories === 0;
  if (!known) return `<div class="pane">${h1}<p class="lede-big">Check all now writes the first record.</p></div>`;
  if (none) return `<div class="pane">${h1}<p class="lede-big">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const reps = d.repositories.repositories;
  const tile = (n, label) => `<div class="tile"><b class="num">${n}</b><span>${esc(label)}</span></div>`;
  const tiles = `<div class="tiles">${tile(d.repositories.totals.repositories, "repositories watched")}${tile(t.runs, t.runs === 1 ? "check run" : "checks run")}${tile(t.leaks_found, t.leaks_found === 1 ? "leak found" : "leaks found")}${tile(st.totals.open_now, "open now")}</div>`;
  const row = (r) => {
    const leaks = openLeaksOf(d, r.name);
    const blank = r.state === "not_checked" || r.state === "unreadable";
    const blind = r.state === "unreadable" && leaks.length ? `The last check could not read it, so this find is not confirmed.` : "";
    const act = leaks.length ? leaks.map((l) => `<span class="rr-leak">${esc(KIND[l.kind])} <span class="quiet num">open ${esc(fmtAge(l.age_ms))}</span></span>${nextControl(l.next_step)}`).join("") + (blind ? nextControl("grant_read_access") : "") : r.state === "unreadable" ? nextControl("grant_read_access") : r.state === "not_checked" ? `<span class="quiet">Check all now includes it.</span>` : `<span class="quiet">Nothing open.</span>`;
    return `<li class="rr"><span class="rr-n"><button class="link" data-repo="${esc(r.name)}">${esc(r.name)}</button>${repoTag(r.state)}</span><span class="rr-a">${act}</span><span class="rr-f num">${blank ? "" : r.finds.total == null ? "" : r.finds.total}</span>${blind ? `<span class="rr-blind quiet">${blind}</span>` : ""}</li>`;
  };
  const ordered = reps.slice().sort((x, y) => (y.state === "leak_open") - (x.state === "leak_open") || (y.state === "unreadable") - (x.state === "unreadable"));
  return `${h1}${tiles}<div class="cols2">
    <section class="colA"><h2>Repositories <span class="quiet">· leaks found in the last check</span></h2><ul class="rrs">${ordered.map(row).join("")}</ul>${reportLine(d)}</section>
    <section class="colB"><h2>Checks, newest first <span class="quiet">· ${esc(fmtRange(st.range))}</span></h2>${log(d)}</section></div>`;
}

function log(d) {
  const runs = d.runs.runs;
  if (!runs.length) return `<p class="empty-note">No checks yet. Check all now runs the first one.</p>`;
  const rows = runs.map((r) => `<tr><td class="num">${esc(fmtDay(r.started_at))} <span class="quiet">${esc(clockShort(r.started_at))}</span></td><td>${outcomeTag(r.outcome)}</td><td class="num r">${r.finds.total == null ? `<span class="quiet">Unknown</span>` : r.finds.total}</td></tr>`).join("");
  const cut = d.runs.page.total > d.runs.page.size ? `<p class="quiet cover"><span class="num">${runs.length}</span> of <span class="num">${d.runs.page.total}</span> checks shown. The totals count all of them.</p>` : "";
  return `<table class="tbl"><thead><tr><th>Checked <span class="zone">(${esc(zoneLabel(runs[0].started_at))})</span></th><th>Result</th><th class="r">Found</th></tr></thead><tbody>${rows}</tbody></table>${cut}`;
}

function inspector(d, ui) {
  const reps = d.repositories ? d.repositories.repositories : [];
  const r = reps.find((x) => x.name === ui.repo) || firstToLook(reps);
  if (!r && d.error) return `<div class="pane"><header class="ph"><h1 class="t unknown">Engine not running</h1></header>${errorBanner(d)}</div>`;
  if (!r) return `<div class="pane"><header class="ph"><h1 class="t unknown">Nothing is watched yet</h1><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></header></div>`;
  const leaks = openLeaksOf(d, r.name);
  const leakBlock = leaks.map((l) => `<div class="lrow"><span><b>${esc(KIND[l.kind])}</b> <span class="quiet num">Open ${esc(fmtAge(l.age_ms))}</span></span><span class="act">${nextControl(l.next_step)}</span></div>`).join("");
  const kinds = r.finds.by_kind.length ? `<p class="kt">${r.finds.by_kind.map((k) => `<span class="tag">${esc(KIND[k.kind])} <span class="num">${k.count}</span></span>`).join(" ")}</p>` : "";
  const note = r.state === "unreadable" ? `<p class="note warn"><b>Spillproof cannot read this repository.</b> It is not counted as clear. ${nextControl("grant_read_access")}</p>`
    : r.state === "not_checked" ? `<p class="note">This repository has not been checked yet. Check all now includes it.</p>` : "";
  return `<div class="insp"><header class="ph"><h1 class="t plain">${esc(r.name)}</h1><p>${repoTag(r.state)}</p></header>
    ${note}${leakBlock ? `<section class="sec"><h2>Open now</h2>${leakBlock}</section>` : ""}
    <dl class="kv"><dt>Last check</dt><dd class="num">${r.last_check.value ? esc(fmtAgo(d.status ? d.status.generated_at : r.last_check.value, r.last_check.value)) : unk(r.last_check.unknown_reason)}</dd>
      <dt>Leaks found</dt><dd>${r.finds.total == null ? unk(r.finds.unknown_reason) : `<span class="num">${r.finds.total}</span>`}</dd></dl>
    ${kinds ? `<section class="sec"><h2>By kind</h2>${kinds}</section>` : ""}</div>`;
}

function repoList(d, ui) {
  const reps = d.repositories ? d.repositories.repositories : [];
  if (!reps.length && d.error) return `<div class="pane"><header class="ph"><h1 class="t unknown">Engine not running</h1></header>${errorBanner(d)}</div>`;
  if (!reps.length) return `<div class="pane"><header class="ph"><h1 class="t unknown">Nothing is watched yet</h1><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></header></div>`;
  const cur = (reps.find((x) => x.name === ui.repo) || firstToLook(reps)).name;
  // For a repository not checked or not readable the State tag says why; the other cells just read Unknown.
  const blank = (r) => r.state === "not_checked" || r.state === "unreadable";
  const rows = reps.map((r) => `<tr class="${r.name === cur ? "sel" : ""}"><td><button class="link rowlink" data-repo="${esc(r.name)}" ${r.name === cur ? 'aria-current="true"' : ""}>${esc(r.name)}</button></td><td>${repoTag(r.state)}</td><td class="num quiet nw hide-s">${blank(r) ? unk() : r.last_check.value ? esc(fmtAgo(d.status ? d.status.generated_at : r.last_check.value, r.last_check.value)) : unk(r.last_check.unknown_reason)}</td><td class="nw">${blank(r) ? unk() : r.finds.total == null ? unk(r.finds.unknown_reason) : `<span class="num">${r.finds.total}</span>`}</td></tr>`).join("");
  return `<div class="two"><div class="pane list"><table class="tbl"><thead><tr><th>Repository <span class="quiet num">${d.repositories.totals.repositories}</span></th><th>State</th><th class="hide-s">Checked</th><th>Finds</th></tr></thead><tbody>${rows}</tbody></table></div>${inspector(d, ui)}</div>`;
}

function rulesPage(d) {
  const found = new Map((d.status && d.status.totals.by_kind || []).map((k) => [k.kind, k.count]));
  const known = d.status && d.status.totals.unknown_reason == null;
  const pl = d.rules.private_list;
  const rows = d.rules.checks.map((c) => `<tr><td><b>${esc(KIND[c.id])}</b></td><td class="quiet hide-s">${esc(c.text)}</td>
    <td class="num r">${!known ? "" : found.has(c.id) ? found.get(c.id) : `<span class="quiet">${esc(noneWord(d))}</span>`}</td></tr>`).join("");
  return `<div class="pane"><header class="ph"><h1 class="t plain">Rules</h1>
      <p class="quiet">${known ? "" : `Found counts: ${esc(unknownText(d.status ? d.status.totals.unknown_reason : "engine_unavailable")).toLowerCase()}. `}${pl.state === "in_use" ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use, so private words and names are not checked." : esc(unknownText(pl.unknown_reason))}</p></header>
    <table class="tbl sec"><thead><tr><th>Looks for</th><th class="hide-s">What it does</th><th class="r">Found</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

export function window(d, ui) {
  const main = ui.view === "rules" ? rulesPage(d) : ui.view === "repos" ? repoList(d, ui) : home(d);
  const tab = (id, label) => `<button data-go="${id}" ${ui.view === id ? 'aria-current="page"' : ""}>${label}</button>`;
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span><nav class="seg" aria-label="Views">${tab("home", "Home")}${tab("repos", "Repositories")}${tab("rules", "Rules")}</nav><span class="spacer"></span>${statusPill(d)}<span class="check">${checkControl(d, ui)}</span></header>
    <main class="main scroll">${main}</main>`;
}

export function menuPanel(d, ui) {
  const s = sayHeadline(d);
  const reps = d.repositories ? d.repositories.repositories : [];
  const rows = reps.map((r) => `<li><button class="mp-row" data-repo="${esc(r.name)}"><span>${esc(r.name)}</span>${repoTag(r.state)}</button></li>`).join("");
  const lk = (d.status && d.status.open_leaks || []).map((l) => `<li class="mp-leak"><button class="mp-row" data-repo="${esc(l.repository)}"><b>${esc(l.repository)}</b><span class="quiet">${esc(KIND[l.kind])} · open ${esc(fmtAge(l.age_ms))}</span><span class="mp-next">${esc(NEXT_STEP[l.next_step])}</span></button></li>`).join("");
  return `<div class="mp"><b class="mp-t ${s.tone}">${esc(s.text)}</b>${errorBanner(d)}
    ${lk ? `<ul class="mp-list mp-leaks">${lk}</ul>` : ""}${rows ? `<ul class="mp-list">${rows}</ul>` : ""}
    <div class="mp-actions">${checkControl(d, ui)}</div></div>`;
}
