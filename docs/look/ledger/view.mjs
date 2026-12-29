// Ledger: time is the spine. One sentence, what is open, then one chart of the checks.
import { KIND, NEXT_STEP, SCOPE, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, fmtDuration, unknownText, headline, openWords, openSplit, zoneLabel } from "../shared/data.mjs";
import { lastCheckAgo, sayHeadline, outcomeTag, repoTag, checkControl, shape, menuIcon, nextControl, hasUnread } from "../shared/parts.mjs";

export const name = "Ledger";

const kinds = (list) => list.map((k) => `${esc(KIND[k.kind])} <span class="num">${k.count}</span>`).join(", ");
const stat = (label, value) => `<div class="stat"><div class="stat-v">${value}</div><div class="stat-l">${esc(label)}</div></div>`;
const noRepos = (d) => d.repositories && d.repositories.totals.repositories === 0;

// The shared sentence, but a count the engine could not make is never printed ("null leaks").
function say(d) {
  const h = headline(d);
  return h.tone === "leak" && h.open == null ? { tone: "leak", text: "Leaks are open" } : sayHeadline(d);
}

function sentence(d) {
  const s = say(d);
  const icon = { leak: shape("leak"), clear: shape("ok"), partial: shape("warn"), unknown: shape("mute"), empty: shape("mute") }[s.tone];
  return `<h1 class="lead answer ${s.tone}"><span class="lead-icon">${icon}</span><span>${esc(s.text)}</span></h1>`;
}

// The title-bar mark: a count always names its kind ("2 leaks open", never "2 open").
function pill(d) {
  const h = headline(d);
  const map = {
    leak: ["leak", "leak", openWords(h)],
    clear: ["ok", "ok", "No leaks open"],
    partial: ["warn", "warn", "Not every repository read"],
    unknown: ["mute", "mute", d.error ? "Engine not running" : unknownText(h.reason)],
    empty: ["mute", "mute", "Nothing watched"],
  }[h.tone];
  return `<span class="pill ${map[0]}" role="status">${shape(map[1])}<span>${esc(map[2])}</span></span>`;
}

// When the engine does not answer, the pill and the heading say so; this adds only what to do.
function offlineNote(d) {
  return d.error ? `<p class="note warn" role="alert">${esc(d.error.error.next_step)}</p>` : "";
}

// The last check, in one plain sentence. Which repositories could not be read is told once, in the list of open leaks and in Repositories.
function reportLine(d) {
  const r = d.report;
  if (!r || r.state === "running" || r.repositories_total === 0) return "";
  const found = r.totals.total == null ? "" : r.totals.total > 0 ? ` It found <span class="num">${r.totals.total}</span> ${r.totals.total === 1 ? "leak" : "leaks"}.` : r.repositories_unreadable ? "" : " It found nothing.";
  return `<p class="report quiet">${r.state === "failed" ? "The last check failed" : "Last check"} ${lastCheckAgo(d)}.${found}</p>`;
}

// What each check covered, under its time, so a check of one repository never reads as an all-clear day.
function scopeText(r, d) {
  const un = d && d.report && d.report.started_at === r.started_at ? d.report.repositories_unreadable : 0;
  return scopeBase(r) + (un ? `, ${un} not read` : "");
}
function scopeBase(r) {
  const n = r.repositories_checked && r.repositories_checked.value;
  if (r.scope === "full_check") return n != null ? `All ${n}` : "All";
  if (r.scope === "one_repository") return n != null ? `${n} repo` : "1 repo";
  if (r.scope === "push_screen") return "Push";
  return "Unknown";
}

// One line for each check, newest first. A bar for the finds sits in the line only when the check counted;
// a check that stopped, failed or could not count says why in words, so no line is an empty drawing.
const REASON = { stopped: "Stopped before it counted", failed: "Failed before it counted" };
// The engine says there is a next page. The sample answer holds none, so the control shows that answer.
function older(d) {
  if (!d.runs.page.next_cursor) return "";
  return `<details class="older"><summary class="btn">Show older checks</summary><p class="quiet cover">The sample answer holds no older page of checks.</p></details>`;
}
function log(d, ui = {}) {
  const runs = d.runs.runs.filter((r) => !(ui.stopped && r.outcome === "running"));
  if (!runs.length) return { html: `<p class="empty-note">No finished checks to draw.</p>`, zone: zoneLabel(d.status.range.from) };
  const max = Math.max(1, ...runs.map((r) => r.finds.total || 0));
  const rows = runs.map((r) => {
    const known = r.finds.total != null;
    const leak = r.outcome === "leaks_found";
    const n = r.repositories_checked && r.repositories_checked.value;
    const title = `${fmtDay(r.started_at)} ${fmtClock(r.started_at)}. ${SCOPE[r.scope]}${n != null ? `, ${n} checked` : ""}${r.duration_ms.value != null ? `. Took ${fmtDuration(r.duration_ms.value)}` : ""}`;
    const what = known
      ? `<span class="lbar"><i class="${leak ? "leak" : "clear"}" style="width:${r.finds.total === 0 ? 0 : Math.max(4, Math.round((r.finds.total / max) * 100))}%"></i></span><b class="num lv">${r.finds.total}</b><span class="quiet lk">${r.finds.by_kind.map((k) => esc(KIND[k.kind]) + ` <span class="num">${k.count}</span>`).join(", ")}</span>`
      : `<span class="lsay quiet">${r.outcome === "running" ? "Checking now" : REASON[r.outcome] ? esc(REASON[r.outcome]) : esc(unknownText(r.finds.unknown_reason))}</span>`;
    return `<li class="lrow2" tabindex="0" title="${esc(title)}" aria-label="${esc(title)}"><span class="lt num">${esc(fmtDay(r.started_at))} <span class="quiet">${esc(fmtClock(r.started_at))}</span></span><span class="lo">${outcomeTag(r.outcome)}</span><span class="lw">${what}</span><span class="ls num quiet">${esc(scopeText(r, d))}</span></li>`;
  }).join("");
  const all = Math.max(d.runs.page.total, d.status && d.status.totals.unknown_reason == null ? d.status.totals.runs : 0);
  const cut = all > runs.length
    ? `<p class="quiet cover">Newest <span class="num">${runs.length}</span> of <span class="num">${all}</span> checks. The totals above count all <span class="num">${all}</span>.</p>` : "";
  return { html: `<ol class="log" aria-label="Checks, newest first, with the leaks each one found">${rows}</ol>${cut}${older(d)}`, zone: zoneLabel(runs[0].started_at) };
}
function openList(d) {
  const open = d.status.open_leaks;
  if (!open.length) return "";
  const { unconfirmed } = openSplit(d);
  const rows = open.map((l) => {
    const un = unconfirmed.includes(l);
    return `<li class="orow${un ? " unconf" : ""}"><span class="on"><button class="link" data-repo="${esc(l.repository)}" title="${esc(l.repository)}">${esc(l.repository)}</button></span><span class="od"><span>${esc(KIND[l.kind])}, open <span class="num">${esc(fmtAge(l.age_ms))}</span></span>${un ? `<span class="unc">Not confirmed: the last check could not read this repository.</span>` : ""}</span><span class="oa">${un ? nextControl("grant_read_access") : nextControl(l.next_step)}</span></li>`;
  }).join("");
  return `<section class="block opens"><h2>Open now</h2><ul class="olist">${rows}</ul></section>`;
}

function offline(d) {
  return `<div class="home">${sentence(d)}${offlineNote(d)}</div>`;
}

function home(d, ui = {}) {
  const st = d.status;
  if (d.error && !st) return offline(d);
  if (!st || !["yes", "no"].includes(st.leaking_now.state)) {
    const first = !st || (st.leaking_now.unknown_reason || "no_record") === "no_record";
    return `<div class="home">${sentence(d)}${first ? `<p class="lede-big">Check all now writes the first record.</p>` : ""}</div>`;
  }
  const t = st.totals, h = headline(d);
  if (noRepos(d)) return `<div class="home">${sentence(d)}<p class="lede-big">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  // Totals the engine could not count read as such, never as "null" or 0.
  const tKnown = t.unknown_reason == null;
  const tv = (n) => tKnown ? `<dd class="num">${n}</dd>` : `<dd class="quiet">${esc(unknownText(t.unknown_reason))}</dd>`;
  let hero;
  if (!d.runs.runs.length) hero = `<p class="empty-note">No checks yet. Check all now runs the first one.</p>`;
  else { const c = log(d, ui); hero = `<h2>Checks, newest first <span class="quiet zone">Times in ${esc(c.zone)}</span></h2>${c.html}`; }
  const facts = `<p class="facts">${d.repositories ? `<span><b class="num">${d.repositories.totals.repositories}</b> ${d.repositories.totals.repositories === 1 ? "repository" : "repositories"} watched</span>` : ""}<span><b class="num">${tKnown ? t.runs : "?"}</b> ${t.runs === 1 ? "check" : "checks"}</span>${tKnown ? `<span><b class="num">${t.leaks_found}</b> ${t.leaks_found === 1 ? "leak" : "leaks"} found</span>` : `<span class="quiet">${esc(unknownText(t.unknown_reason))}</span>`}<span class="quiet">${esc(fmtRange(st.range))}</span></p>`;
  return `${sentence(d)}${facts}${openList(d)}${h.tone === "partial" ? partialNote(h) : ""}<section class="hero">${hero}</section>${reportLine(d)}`;
}
function partialNote(h) {
  return `<p class="note warn"><button class="link" data-go="repos">Open Repositories</button> to see which${h.unread ? " and to give read access" : ""}.</p>`;
}

function repos(d, ui) {
  const r = d.repositories;
  if (!r && d.error) return offline(d);
  if (!r || !r.repositories.length) return `<div class="home"><h1 class="lead empty"><span class="lead-icon">${shape("mute")}</span><span>Nothing is watched yet</span></h1><p class="quiet lede">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  // A row inside the last check says so, so Home and Repositories never give two ages for one check.
  const rep = d.report && d.report.state !== "running" ? d.report : null;
  const inLast = (x) => rep && x.last_check.value && new Date(x.last_check.value) >= new Date(rep.started_at);
  const said = (x) => x.state === "not_checked" || x.state === "unreadable";
  const openBy = new Map(((d.status && d.status.open_leaks) || []).map((l) => [l.repository, l]));
  const step = (x) => openBy.has(x.name) ? `<div class="row-step">${nextControl(said(x) ? "grant_read_access" : openBy.get(x.name).next_step)}${x.state === "unreadable" ? `<div class="quiet">The last check could not read it. Give Spillproof read access to this repository, then check again.</div>` : ""}</div>` : x.state === "unreadable" ? `<div class="row-step quiet">Give Spillproof read access to this repository, then check again.</div>` : "";
  const rows = r.repositories.map((x) => `
    <tr ${x.name === ui.repo ? 'class="sel" data-sel aria-current="true"' : ""}><td class="name-c"><b title="${esc(x.name)}">${esc(x.name)}</b></td><td>${repoTag(x.state)}</td>
      <td class="quiet num">${said(x) && !x.last_check.value ? "" : inLast(x) ? "In the last check" : x.last_check.value ? esc(fmtAgo(d.status ? d.status.generated_at : x.last_check.value, x.last_check.value)) : esc(unknownText(x.last_check.unknown_reason))}</td>
      <td class="finds-c">${x.finds.total == null ? (said(x) ? (openBy.has(x.name) ? `${esc(KIND[openBy.get(x.name).kind])}, open <span class="num">${esc(fmtAge(openBy.get(x.name).age_ms))}</span> <span class="quiet">Not confirmed</span>` : "") : `<span class="quiet">${esc(unknownText(x.finds.unknown_reason))}</span>`) : x.finds.total === 0 ? `<span class="quiet">None</span>` : `<span class="num">${x.finds.total}</span> <span class="quiet">${kinds(x.finds.by_kind)}</span>`}${step(x)}</td></tr>`).join("");
  return `<div class="home"><h1 class="lead plain">Repositories <span class="quiet num cnt">${r.totals.repositories}</span></h1>
    <p class="quiet lede">${r.totals.by_state.map((s) => `<span class="num">${s.count}</span> ${esc(({ clear: "clear", leak_open: "with a leak", not_checked: "not checked yet", unreadable: "not readable" })[s.state] || "unknown")}`).join(" · ")}</p>
    <table class="tbl"><thead><tr><th>Name</th><th>State</th><th>Last check</th><th>Finds</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function rules(d) {
  const found = new Map((d.status && d.status.totals.by_kind || []).map((k) => [k.kind, k.count]));
  const known = d.status && d.status.totals.unknown_reason == null;
  const never = known && d.status.totals.runs === 0;
  const items = d.rules.checks.map((c) => `
    <li class="rule"><div><b>${esc(KIND[c.id])}</b><div class="quiet">${esc(c.text)}</div></div>
      <div class="rule-n">${!known ? "" : never ? `<span class="quiet">Not checked yet</span>` : found.has(c.id) ? `<span class="num">${found.get(c.id)}</span> found` : `<span class="quiet">None found</span>`}</div></li>`).join("");
  const readNote = known && hasUnread(d) ? " Counts are for the repositories read." : "";
  const pl = d.rules.private_list;
  const plText = pl.state === "in_use" ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use. Private words and names are not checked." : `Private list: ${unknownText(pl.unknown_reason).toLowerCase()}.`;
  return `<div class="home"><h1 class="lead plain">Rules</h1><p class="quiet lede">${esc(plText)}${readNote}${known ? "" : ` Found counts: ${esc(unknownText(d.status ? d.status.totals.unknown_reason : "engine_unavailable")).toLowerCase()}.`}</p><ul class="rules">${items}</ul></div>`;
}

export function window(d, ui) {
  const tab = (id, label) => `<button data-go="${id}" ${ui.view === id ? 'aria-current="page"' : ""}>${label}</button>`;
  const body = ui.view === "repos" ? repos(d, ui) : ui.view === "rules" ? rules(d) : home(d, ui);
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span>${pill(d)}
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
