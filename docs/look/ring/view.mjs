// Ring: the watch as a whole. One ring shows how every watched repository stands; under it, the
// checks are a plain log, newest first. A leak is an action strip across the top, not a chart mark.
import { KIND, REPO_STATE, SCOPE, OUTCOME, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, fmtDuration, unknownText, headline, zoneLabel } from "../shared/data.mjs";
import { statusPill, sayHeadline, repoTag, outcomeTag, checkControl, shape, menuIcon, errorBanner, reportLine, nextControl, noneWord, lastCheckAgo, runChart, figures } from "../shared/parts.mjs";

export const name = "Ring";
const TONE = { clear: "ok", leak_open: "leak", not_checked: "mute", unreadable: "warn" };
const WORD = { clear: "clear", leak_open: "with a leak", not_checked: "not checked yet", unreadable: "not readable" };

function ring(d, size) {
  const r = d.repositories;
  if (!r || !r.totals.repositories) return `<div class="ring empty"><span>0</span><small>watched</small></div>`;
  const total = r.totals.repositories, R = 52, C = 2 * Math.PI * R;
  let off = 0;
  const arcs = r.totals.by_state.filter((s) => s.count > 0).map((s) => {
    const len = (s.count / total) * C, seg = `<circle class="arc ${TONE[s.state] || "mute"}" cx="70" cy="70" r="${R}" stroke-dasharray="${Math.max(len - 3, 1)} ${C}" stroke-dashoffset="${-off}"/>`;
    off += len; return seg;
  }).join("");
  const legend = r.totals.by_state.map((s) => `<li><span class="sw ${TONE[s.state] || "mute"}"></span><span class="num">${s.count}</span> ${esc(WORD[s.state] || "unknown")}</li>`).join("");
  return `<div class="ringwrap ${size || ""}"><svg viewBox="0 0 140 140" class="ringsvg" role="img" aria-label="${esc(r.totals.by_state.map((s) => `${s.count} ${WORD[s.state] || "unknown"}`).join(", "))}"><circle class="track" cx="70" cy="70" r="${R}"/><g transform="rotate(-90 70 70)">${arcs}</g></svg>
    <div class="ringmid"><b class="num">${total}</b><small>watched</small></div></div><ul class="legend">${legend}</ul>`;
}

function strip(d) {
  const open = d.status ? d.status.open_leaks : [];
  const stateOf = (n) => { const r = d.repositories && d.repositories.repositories.find((x) => x.name === n); return r ? r.state : null; };
  if (!open.length) return "";
  return `<ul class="strip">${open.map((l) => `<li class="alert"><div><button class="link" data-repo="${esc(l.repository)}">${esc(l.repository)}</button><span>${esc(KIND[l.kind])} · open <span class="num">${esc(fmtAge(l.age_ms))}</span></span>${stateOf(l.repository) && stateOf(l.repository) !== "leak_open" ? `<span class="conflict">The status reports this leak, but the repository now reads "${esc(REPO_STATE[stateOf(l.repository)].toLowerCase())}". Check again to settle it.</span>` : ""}</div>${nextControl(l.next_step)}</li>`).join("")}</ul>`;
}

function tape(d) {
  const runs = d.runs ? d.runs.runs : [];
  if (!runs.length) return `<p class="quiet">No checks yet. Check all now runs the first one.</p>`;
  const rows = runs.map((r) => `<tr><td class="num">${esc(fmtDay(r.started_at))} ${esc(fmtClock(r.started_at))}</td><td>${outcomeTag(r.outcome)}</td><td>${esc(SCOPE[r.scope])}</td>
    <td class="num">${r.finds.total == null ? `<span class="quiet">${esc(unknownText(r.finds.unknown_reason))}</span>` : r.finds.total}</td>
    <td class="num quiet">${r.duration_ms.value != null ? esc(fmtDuration(r.duration_ms.value)) : esc(unknownText(r.duration_ms.unknown_reason))}</td></tr>`).join("");
  return `<table class="tbl tape"><thead><tr><th>Checked (${esc(zoneLabel(runs[0].started_at))})</th><th>Result</th><th>Scope</th><th>Finds</th><th>Took</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function home(d) {
  const st = d.status;
  if (d.error && !st) return `<div class="pad">${errorBanner(d)}</div>`;
  if (!st || !["yes", "no"].includes(st.leaking_now.state)) return `<div class="pad"><p class="big">Nothing recorded yet.</p><p class="quiet">Check all now writes the first record.</p></div>`;
  const t = st.totals;
  if (d.repositories && d.repositories.totals.repositories === 0) return `<div class="pad"><p class="big">Nothing is watched yet.</p><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const sh = sayHeadline(d);
  return `<div class="pad"><h1 class="verdict ${sh.tone}">${esc(sh.text)}</h1>${strip(d)}${figures(d)}
    <div class="two"><section class="chartcol">${runChart(d, {})}<h2 class="logh">Log: the newest ${d.runs.runs.length} of ${t.runs} ${t.runs === 1 ? "check" : "checks"}</h2>${tape(d)}${reportLine(d)}</section>
    <section class="ringcol"><h2>Repositories</h2>${ring(d)}</section></div></div>`;
}

function repos(d, ui) {
  const r = d.repositories;
  if (!r && d.error) return `<div class="pad">${errorBanner(d)}</div>`;
  if (!r || !r.repositories.length) return `<div class="pad"><p class="big">Nothing is watched yet.</p></div>`;
  const cards = r.repositories.map((x) => `<li class="card ${TONE[x.state] || "mute"}" ${x.name === ui.repo ? "data-sel" : ""}><b>${esc(x.name)}</b>${repoTag(x.state)}
    <span class="quiet">${x.state === "not_checked" ? "No check yet" : x.last_check.value ? "Checked " + esc(fmtAgo(d.status ? d.status.generated_at : x.last_check.value, x.last_check.value)) : esc(unknownText(x.last_check.unknown_reason))}</span>
    <span>${x.state === "not_checked" ? "" : x.finds.total == null ? `<span class="quiet">${esc(unknownText(x.finds.unknown_reason))}</span>` : `<span class="num">${x.finds.total}</span> ${x.finds.total === 1 ? "find" : "finds"}`}</span></li>`).join("");
  return `<div class="pad"><h2>${r.totals.repositories} repositories</h2><ul class="cards">${cards}</ul></div>`;
}

function rules(d) {
  const found = new Map((d.status && d.status.totals.by_kind || []).map((k) => [k.kind, k.count]));
  const known = d.status && d.status.totals.unknown_reason == null;
  const pl = d.rules.private_list;
  const items = d.rules.checks.map((c) => `<li><b>${esc(KIND[c.id])}</b><span class="quiet">${esc(c.text)}</span><span>${!known ? "" : found.has(c.id) ? `<span class="tag leak">${shape("leak")}<span class="num">${found.get(c.id)}</span> found</span>` : `<span class="quiet">${esc(noneWord(d))}</span>`}</span></li>`).join("");
  return `<div class="pad"><h2>Rules</h2><p class="quiet">${pl.state === "in_use" ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use. Private words and names are not checked." : esc(unknownText(pl.unknown_reason))}</p><ul class="rulesgrid">${items}</ul></div>`;
}

export function window(d, ui) {
  const tab = (id, label) => `<button data-go="${id}" ${ui.view === id ? 'aria-current="page"' : ""}>${label}</button>`;
  const body = ui.view === "repos" ? repos(d, ui) : ui.view === "rules" ? rules(d) : home(d);
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span><nav class="seg" aria-label="Views">${tab("home", "Home")}${tab("repos", "Repositories")}${tab("rules", "Rules")}</nav><span class="spacer"></span>${statusPill(d)}<span class="check">${checkControl(d, ui)}</span></header>
    <main class="body scroll">${body}</main>`;
}

export function menuPanel(d, ui) {
  const open = d.status ? d.status.open_leaks : [];
  const s = sayHeadline(d), ago = lastCheckAgo(d);
  const first = open[0];
  const newest = first ? `<p class="mp-new"><b>${esc(first.repository)}</b><br><span class="quiet">${esc(KIND[first.kind])}, open ${esc(fmtAge(first.age_ms))}</span></p>${open.length > 1 ? `<p class="quiet mp-last">and <span class="num">${open.length - 1}</span> more in the window</p>` : ""}` : "";
  return `<div class="mp"><div class="mp-head ${s.tone}"><span class="lead-icon">${menuIcon(d, ui)}</span><b>${open.length ? `<span class="num">${open.length}</span> open` : esc(s.text)}</b></div>${errorBanner(d)}${newest}${ago ? `<p class="quiet mp-last">Last check ${ago}</p>` : ""}<div class="mp-actions">${checkControl(d, ui)}<button class="btn" data-go="home">Open Spillproof</button></div></div>`;
}
