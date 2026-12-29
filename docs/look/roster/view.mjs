// Roster: the repositories are the spine. A sidebar lists them; each one has its own page.
import { KIND, NEXT_STEP, SCOPE, OUTCOME, REPO_STATE, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, unknownText, openLeaksOf, firstToLook, zoneLabel, fmtDuration, dayList, dayId } from "../shared/data.mjs";
import { statusPill, sayHeadline, outcomeTag, repoTag, checkControl, shape, errorBanner, reportLine, nextControl, noneWord } from "../shared/parts.mjs";

export const name = "Roster";

const STATE_SHAPE = { clear: "ok", leak_open: "leak", not_checked: "mute", unreadable: "warn" };
const kindsText = (list) => list.map((k) => `${esc(KIND[k.kind])} <span class="num">${k.count}</span>`).join(", ");
const unk = (r) => `<span class="quiet">${esc(unknownText(r))}</span>`;

function inlineBar(r, max) {
  if (r.finds.total == null) return `<span class="quiet">Unknown</span>`;
  const w = r.finds.total === 0 ? 0 : Math.max(6, Math.round((r.finds.total / max) * 100));
  return `<span class="ib"><span class="ib-bar ${r.outcome === "leaks_found" ? "leak" : ""}" style="width:${w}%"></span></span><span class="num ib-n">${r.finds.total}</span>`;
}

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
    const here = g.here, older = g.older, day = g.from;
    const label = g.from === g.to ? fmtDay(g.from) : `${fmtDay(g.from)} to ${fmtDay(g.to)}`;
    const bars = here.map((r) => {
      const known = r.finds.total != null;
      const tip = `${fmtDay(r.started_at)} ${fmtClock(r.started_at)}. ${OUTCOME[r.outcome]}. ${SCOPE[r.scope]}. ${known ? `${r.finds.total} found` : unknownText(r.finds.unknown_reason)}${r.duration_ms.value != null ? `. Took ${fmtDuration(r.duration_ms.value)}` : ""}`;
      const h = known ? (r.finds.total === 0 ? 2 : Math.max(8, Math.round((r.finds.total / max) * 100))) : 0;
      return `<li title="${esc(tip)}" aria-label="${esc(tip)}"><span class="sv">${known ? `<span class="num">${r.finds.total}</span>` : ""}</span><span class="sbw">${known ? `<i class="sb ${r.finds.total ? "leak" : ""}" style="height:${h}%"></i>` : `<i class="sb unk"></i>`}</span><span class="so">${shape(({ failed: "fail", stopped: "stop", running: "run", clear: "ok", leaks_found: "leak" })[r.outcome] || "mute")}</span></li>`;
    }).join("");
    return `<li class="ds ${here.length ? "" : older ? "idle older" : "idle"}" ${older ? 'title="Older checks are not loaded" aria-label="Older checks are not loaded"' : ""}><ol class="dbars">${bars}</ol><span class="dl num">${esc(label)}${older ? `<span class="dl2">not loaded</span>` : ""}</span></li>`;
  }).join("");
  const cov = cut ? `<p class="quiet cover">The latest checks of <span class="num">${d.runs.page.total}</span> on record are drawn. Older ones are not loaded.</p>` : "";
  return `${cov}<ol class="strip" aria-label="Leaks found by each check, one slot for each day, oldest first">${slots}</ol>`;
}

function history(d) {
  const runs = d.runs.runs;
  if (!runs.length) return `<p class="empty-note">No checks yet. Check all now runs the first one.</p>`;
  const max = Math.max(1, ...runs.map((r) => r.finds.total || 0));
  const rows = runs.map((r) => `<tr>
      <td class="num">${esc(fmtDay(r.started_at))} <span class="quiet">${esc(fmtClock(r.started_at))}</span></td>
      <td>${outcomeTag(r.outcome)}</td><td class="quiet hide-s">${esc(SCOPE[r.scope] || r.scope)}</td>
      <td class="num hide-s">${r.repositories_checked.value == null ? unk(r.repositories_checked.unknown_reason) : r.repositories_checked.value}</td>
      <td class="finds num">${r.finds.total == null ? "<span class=\"quiet\">Unknown</span>" : r.finds.total}</td></tr>`).join("");
  const more = d.runs.page.total > d.runs.page.size ? `<p class="quiet cover"></p>` : "";
  return `${strip(d)}<table class="tbl"><thead><tr><th>Checked <span class="zone">(${esc(zoneLabel(runs[0].started_at))})</span></th><th>Result</th><th class="hide-s">Scope</th><th class="hide-s">Repositories</th><th>Leaks found</th></tr></thead><tbody>${rows}</tbody></table>${more}`;
}

function openCards(d) {
  const open = d.status.open_leaks;
  if (!open.length) return "";
  return `<section class="sec"><h2>Open now</h2>${open.map((l) => `<div class="lrow col"><span><button class="link" data-repo="${esc(l.repository)}">${esc(l.repository)}</button> <span class="quiet">${esc(KIND[l.kind])} · open <span class="num">${esc(fmtAge(l.age_ms))}</span></span></span><span class="act">${nextControl(l.next_step)}</span></div>`).join("")}</section>`;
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
  const t = known ? st.totals : null;
  const none = d.repositories && d.repositories.totals.repositories === 0;
  if (!known) return `<div class="pane"><p class="lede-big">Check all now writes the first record.</p></div>`;
  if (none) return `<div class="pane"><p class="lede-big">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  return `<div class="cols">
    <section class="colL"><h2>Checks</h2>${history(d)}</section>
    <aside class="colR">${openCards(d)}${needsLook(d)}
      <section class="sec"><h2>${esc(fmtRange(st.range))}</h2><dl class="facts-dl">${d.repositories ? `<dt>Repositories watched</dt><dd class="num">${d.repositories.totals.repositories}</dd>` : ""}<dt>Checks</dt><dd class="num">${t.runs}</dd><dt>Repository checks</dt><dd class="num">${t.repositories_checked}</dd><dt>Leaks found</dt><dd class="num">${t.leaks_found}</dd></dl>
      ${t.by_kind.length ? `<p class="kt">${t.by_kind.map((k) => `<span class="tag">${esc(KIND[k.kind])} <span class="num">${k.count}</span></span>`).join(" ")}</p>` : ""}${reportLine(d)}</section></aside></div>`;
}

function inspector(d, ui) {
  const reps = d.repositories ? d.repositories.repositories : [];
  const r = reps.find((x) => x.name === ui.repo) || firstToLook(reps);
  if (!r && d.error) return `<div class="pane"><header class="ph"><h1 class="t unknown">Engine not running</h1></header>${errorBanner(d)}</div>`;
  if (!r) return `<div class="pane"><header class="ph"><h1 class="t unknown">Nothing is watched yet</h1><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></header></div>`;
  const leaks = openLeaksOf(d, r.name);
  const leakBlock = leaks.map((l) => `<div class="lrow"><span><b>${esc(KIND[l.kind])}</b> <span class="quiet num">Open ${esc(fmtAge(l.age_ms))}</span></span><span class="act">${nextControl(l.next_step)}</span></div>`).join("");
  const maxK = Math.max(1, ...r.finds.by_kind.map((z) => z.count));
  const kinds = r.finds.by_kind.length ? `<ul class="kinds">${r.finds.by_kind.map((k) => `<li><span>${esc(KIND[k.kind])}</span><span class="kb"><i style="width:${Math.round((k.count / maxK) * 100)}%"></i></span><span class="num">${k.count}</span></li>`).join("")}</ul>` : "";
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
  const rows = reps.map((r) => `<tr class="${r.name === cur ? "sel" : ""}"><td><button class="link rowlink" data-repo="${esc(r.name)}" ${r.name === cur ? 'aria-current="true"' : ""}>${esc(r.name)}</button></td><td>${repoTag(r.state)}</td><td class="num quiet nw">${r.last_check.value ? esc(fmtAgo(d.status ? d.status.generated_at : r.last_check.value, r.last_check.value)) : unk(r.last_check.unknown_reason)}</td><td class="nw">${r.finds.total == null ? unk(r.finds.unknown_reason) : `<span class="num">${r.finds.total}</span>`}</td></tr>`).join("");
  return `<div class="two"><div class="pane list"><table class="tbl"><thead><tr><th>Repository <span class="quiet num">${d.repositories.totals.repositories}</span></th><th>State</th><th>Checked</th><th>Finds</th></tr></thead><tbody>${rows}</tbody></table></div>${inspector(d, ui)}</div>`;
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
