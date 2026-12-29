// Ledger: time is the spine. One sentence, what is open, then one chart of the checks.
import { KIND, NEXT_STEP, SCOPE, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, fmtDuration, unknownText, headline, zoneLabel, dayList, dayId } from "../shared/data.mjs";
import { lastCheckAgo, statusPill, sayHeadline, outcomeTag, repoTag, checkControl, shape, menuIcon, errorBanner, reportLine, nextControl, noneWord } from "../shared/parts.mjs";

export const name = "Ledger";

const kinds = (list) => list.map((k) => `${esc(KIND[k.kind])} <span class="num">${k.count}</span>`).join(", ");
const stat = (label, value) => `<div class="stat"><div class="stat-v">${value}</div><div class="stat-l">${esc(label)}</div></div>`;
const noRepos = (d) => d.repositories && d.repositories.totals.repositories === 0;

function sentence(d) {
  const s = sayHeadline(d);
  const icon = { leak: shape("leak"), clear: shape("ok"), partial: shape("warn"), unknown: shape("mute"), empty: shape("mute") }[s.tone];
  return `<h1 class="lead ${s.tone}"><span class="lead-icon">${icon}</span><span>${esc(s.text)}</span></h1>`;
}

// One slot for each day from the start of the range to the last check: a day with no check stays
// visible, and checks of one day stand side by side in their slot.
function chart(d) {
  const runs = d.runs.runs.slice().reverse();
  const max = Math.max(1, ...runs.map((r) => r.finds.total || 0));
  const edges = [...runs.map((r) => r.started_at), d.status.range.from, d.status.range.to];
  const days = dayList(edges);
  const col = (r) => {
    const known = r.finds.total != null;
    const cls = r.outcome === "leaks_found" ? "leak" : "clear";
    const h = known ? (r.finds.total === 0 ? 3 : Math.max(8, Math.round((r.finds.total / max) * 100))) : 0;
    const val = known ? `<span class="num">${r.finds.total}</span>` : `<span class="quiet">Unknown</span>`;
    const title = `${fmtDay(r.started_at)} ${fmtClock(r.started_at)}. ${OUT_NAME(r)}. ${SCOPE[r.scope]}. ${known ? (r.finds.by_kind.map((k) => `${KIND[k.kind]} ${k.count}`).join(", ") || "Nothing found") : unknownText(r.finds.unknown_reason)}${r.duration_ms.value != null ? `. Took ${fmtDuration(r.duration_ms.value)}` : ""}`;
    return `<div class="col${known && r.finds.total > 0 ? "" : " low"}" tabindex="0" title="${esc(title)}" aria-label="${esc(title)}">
      <div class="col-val">${val}</div>
      <div class="col-track">${known ? `<div class="bar ${cls}" style="height:${h}%"></div>` : `<div class="stub"></div>`}</div>
      <div class="col-out">${outcomeTag(r.outcome)}</div>
      <div class="col-time num quiet">${esc(fmtClock(r.started_at))}</div></div>`;
  };
  const cut = d.runs.page.total > d.runs.page.size;
  const firstDay = dayId(runs[0].started_at);
  // Days with no check are folded into one narrow slot, so the chart spends its width on checks.
  const groups = [];
  for (const day of days) {
    const here = runs.filter((r) => dayId(r.started_at) === dayId(day));
    const older = cut && !here.length && dayId(day) < firstDay;
    const last = groups[groups.length - 1];
    if (!here.length && last && !last.here.length && last.older === older) last.to = day;
    else groups.push({ from: day, to: day, here, older });
  }
  const slots = groups.map((g) => {
    const label = g.from === g.to ? fmtDay(g.from) : `${fmtDay(g.from)} to ${fmtDay(g.to)}`;
    const note = g.older ? "Older checks are not loaded" : "No check";
    return `<li class="slot ${g.here.length ? "" : g.older ? "idle older" : "idle"}" ${g.here.length ? "" : `title="${note}" aria-label="${esc(label)}. ${note}"`}><div class="slot-bars">${g.here.map(col).join("")}</div><div class="slot-day num">${esc(label)}</div></li>`;
  }).join("");
  const more = d.runs.page.total > d.runs.page.size
    ? `<p class="quiet cover"><span class="num">${d.runs.page.total}</span> checks on record, the latest are shown.</p>` : "";
  return { html: `<ol class="bars" aria-label="Leaks found by each check, one slot for each day, oldest first">${slots}</ol>${more}`, zone: zoneLabel(runs[0].started_at) };
}
const OUT_NAME = (r) => ({ clear: "Clear", leaks_found: "Leaks found", failed: "Failed", stopped: "Stopped", running: "Checking" })[r.outcome] || "Unknown";

function openList(d) {
  const open = d.status.open_leaks;
  if (!open.length) return "";
  return `<section class="block"><h2>Open now</h2>${open.map((l) => `<div class="orow"><div><button class="link" data-repo="${esc(l.repository)}">${esc(l.repository)}</button> <span class="quiet">${esc(KIND[l.kind])} · open <span class="num">${esc(fmtAge(l.age_ms))}</span></span></div><div>${nextControl(l.next_step)}</div></div>`).join("")}</section>`;
}

function offline(d) {
  return `<div class="home">${errorBanner(d)}</div>`;
}

function home(d) {
  const st = d.status;
  if (d.error && !st) return offline(d);
  if (!st || !["yes", "no"].includes(st.leaking_now.state)) return `<div class="home"><p class="lede-big">Check all now writes the first record.</p></div>`;
  const t = st.totals, h = headline(d);
  if (noRepos(d)) return `<div class="home"><p class="lede-big">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  let hero;
  if (!d.runs.runs.length) hero = `<p class="empty-note">No checks yet. Check all now runs the first one.</p>`;
  else { const c = chart(d); hero = `<h2>Checks over time <span class="quiet zone">Times in ${esc(c.zone)}</span></h2>${c.html}`; }
  return `<div class="grid">
    <section class="hero">${hero}</section>
    <aside class="rail">
      ${openList(d)}
      ${h.tone === "partial" ? partialNote(h) : ""}
      <section class="block"><h2>${esc(fmtRange(st.range))}</h2>
        <dl class="facts-dl">${d.repositories ? `<dt>Repositories watched</dt><dd class="num">${d.repositories.totals.repositories}</dd>` : ""}<dt>Checks</dt><dd class="num">${t.runs}</dd><dt>Repository checks</dt><dd class="num">${t.repositories_checked}</dd><dt>Leaks found</dt><dd class="num">${t.leaks_found}</dd></dl>
        ${t.by_kind.length ? `<p class="kinds-line">${t.by_kind.map((k) => `<span class="tag mute">${esc(KIND[k.kind])} <span class="num">${k.count}</span></span>`).join(" ")}</p>` : ""}
        ${reportLine(d)}</section>
    </aside></div>`;
}
function partialNote(h) {
  return `<p class="note warn"><b>Not clear yet.</b> <button class="link" data-go="repos">Open Repositories</button> to see which${h.unread ? " and to give read access" : ""}.</p>`;
}

function repos(d, ui) {
  const r = d.repositories;
  if (!r && d.error) return offline(d);
  if (!r || !r.repositories.length) return `<div class="home"><h1 class="lead empty"><span class="lead-icon">${shape("mute")}</span><span>Nothing is watched yet</span></h1><p class="quiet lede">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const rows = r.repositories.map((x) => `
    <tr ${x.name === ui.repo ? 'class="sel" data-sel aria-current="true"' : ""}><td><b>${esc(x.name)}</b></td><td>${repoTag(x.state)}</td>
      <td class="quiet num">${x.last_check.value ? esc(fmtAgo(d.status ? d.status.generated_at : x.last_check.value, x.last_check.value)) : esc(unknownText(x.last_check.unknown_reason))}</td>
      <td class="finds-c">${x.finds.total == null ? `<span class="quiet">${esc(unknownText(x.finds.unknown_reason))}</span>` : x.finds.total === 0 ? `<span class="quiet">None</span>` : `<span class="num">${x.finds.total}</span> <span class="quiet">${kinds(x.finds.by_kind)}</span>`}</td></tr>`).join("");
  return `<div class="home"><h1 class="lead plain">Repositories <span class="quiet num cnt">${r.totals.repositories}</span></h1>
    <p class="quiet lede">${r.totals.by_state.map((s) => `<span class="num">${s.count}</span> ${esc(({ clear: "clear", leak_open: "with a leak", not_checked: "not checked yet", unreadable: "not readable" })[s.state] || "unknown")}`).join(" · ")}</p>
    <table class="tbl"><thead><tr><th>Name</th><th>State</th><th>Last check</th><th>Finds</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function rules(d) {
  const found = new Map((d.status && d.status.totals.by_kind || []).map((k) => [k.kind, k.count]));
  const known = d.status && d.status.totals.unknown_reason == null;
  const items = d.rules.checks.map((c) => `
    <li class="rule"><div><b>${esc(KIND[c.id])}</b><div class="quiet">${esc(c.text)}</div></div>
      <div class="rule-n">${!known ? "" : found.has(c.id) ? `<span class="num">${found.get(c.id)}</span> found` : `<span class="quiet">${esc(noneWord(d))}</span>`}</div></li>`).join("");
  const pl = d.rules.private_list;
  const plText = pl.state === "in_use" ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use. Private words and names are not checked." : unknownText(pl.unknown_reason);
  return `<div class="home"><h1 class="lead plain">Rules</h1><p class="quiet lede">${esc(plText)}${known ? "" : ` Found counts: ${esc(unknownText(d.status ? d.status.totals.unknown_reason : "engine_unavailable")).toLowerCase()}.`}</p><ul class="rules">${items}</ul></div>`;
}

export function window(d, ui) {
  const tab = (id, label) => `<button data-go="${id}" ${ui.view === id ? 'aria-current="page"' : ""}>${label}</button>`;
  const body = ui.view === "repos" ? repos(d, ui) : ui.view === "rules" ? rules(d) : home(d);
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span>
      <nav class="seg" aria-label="Views">${tab("home", "Home")}${tab("repos", "Repositories")}${tab("rules", "Rules")}</nav>
      <span class="spacer"></span>${statusPill(d)}<span class="check">${checkControl(d, ui)}</span></header>
    <main class="body scroll">${body}</main>`;
}

export function menuPanel(d, ui) {
  const s = sayHeadline(d);
  const open = d.status ? d.status.open_leaks : [];
  const list = open.map((l) => `<li><button class="mp-row" data-repo="${esc(l.repository)}"><span>${esc(l.repository)}</span><span class="quiet">${esc(KIND[l.kind])}, ${esc(fmtAge(l.age_ms))}</span></button></li>`).join("");
  const ago = lastCheckAgo(d);
  return `<div class="mp"><div class="mp-head ${s.tone}"><span class="lead-icon">${menuIcon(d, ui)}</span><b>${esc(s.text)}</b></div>
    ${errorBanner(d)}${list ? `<ul class="mp-list">${list}</ul>` : ""}
    ${ago ? `<p class="quiet mp-last">Last check ${ago}</p>` : ""}
    <div class="mp-actions">${checkControl(d, ui)}<button class="btn" data-menu>Close</button></div></div>`;
}
