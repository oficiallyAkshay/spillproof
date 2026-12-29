// Digest: the app reads like a log book. One sentence says where things stand, then each day is a
// heading with what happened in it, in words. Numbers sit inside the sentences.
import { KIND, SCOPE, OUTCOME, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, fmtDuration, unknownText, headline, dayId, zoneLabel } from "../shared/data.mjs";
import { statusPill, sayHeadline, repoTag, checkControl, shape, menuIcon, errorBanner, reportLine, nextControl, noneWord, lastCheckAgo } from "../shared/parts.mjs";

export const name = "Digest";

function sentence(r) {
  const f = r.finds.total;
  const what = { clear: "found nothing", leaks_found: `found <b class="num">${f}</b> ${f === 1 ? "leak" : "leaks"}`, failed: "failed", stopped: "was stopped", running: "is running" }[r.outcome] || "has an unknown result";
  const scope = esc(SCOPE[r.scope]).toLowerCase();
  const took = r.duration_ms.value != null ? `, took ${esc(fmtDuration(r.duration_ms.value))}` : "";
  return `<li class="ev ${r.outcome}"><span class="t num">${esc(fmtClock(r.started_at))}</span><span>The check of ${scope} ${what}${took}${f == null && r.outcome === "clear" ? `. Finds: ${esc(unknownText(r.finds.unknown_reason))}` : ""}.</span></li>`;
}

function days(d) {
  const runs = d.runs ? d.runs.runs : [];
  if (!runs.length) return `<p class="quiet">No checks yet. Check all now runs the first one.</p>`;
  const groups = [];
  for (const r of runs) { const k = dayId(r.started_at); const g = groups.find((x) => x.k === k); if (g) g.runs.push(r); else groups.push({ k, day: fmtDay(r.started_at), runs: [r] }); }
  return groups.map((g) => `<section class="day"><h3>${esc(g.day)}</h3><ul>${g.runs.map(sentence).join("")}</ul></section>`).join("") + `<p class="quiet foot">Times in ${esc(zoneLabel(runs[0].started_at))}.</p>`;
}

function home(d) {
  const st = d.status;
  if (d.error && !st) return `<div class="pad">${errorBanner(d)}</div>`;
  if (!st || !["yes", "no"].includes(st.leaking_now.state)) return `<div class="pad"><p class="big">Nothing recorded yet.</p><p class="quiet">Check all now writes the first record.</p></div>`;
  if (!d.repositories || !d.repositories.totals.repositories) return `<div class="pad"><p class="big">Nothing is watched yet.</p><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const t = st.totals, reps = d.repositories.totals;
  const open = st.open_leaks.map((l) => `<li><button class="link" data-repo="${esc(l.repository)}">${esc(l.repository)}</button>: ${esc(KIND[l.kind]).toLowerCase()}, open <span class="num">${esc(fmtAge(l.age_ms))}</span>. ${nextControl(l.next_step)}</li>`).join("");
  return `<div class="pad"><div class="lede"><p class="big">Spillproof watches <span class="num">${reps.repositories}</span> ${reps.repositories === 1 ? "repository" : "repositories"}.</p>
    <p class="mid">${t.open_now ? `<b class="leakword num">${t.open_now}</b> ${t.open_now === 1 ? "leak is" : "leaks are"} open now.` : "No leak is open."} In ${esc(fmtRange(st.range))} it ran <span class="num">${t.runs}</span> checks and found <span class="num">${t.leaks_found}</span> ${t.leaks_found === 1 ? "leak" : "leaks"}.</p>
    ${open ? `<ul class="openlist">${open}</ul>` : ""}</div><div class="book">${days(d)}</div>${reportLine(d)}</div>`;
}

function repos(d, ui) {
  const r = d.repositories;
  if (!r && d.error) return `<div class="pad">${errorBanner(d)}</div>`;
  if (!r || !r.repositories.length) return `<div class="pad"><p class="big">Nothing is watched yet.</p></div>`;
  const items = r.repositories.map((x) => `<li ${x.name === ui.repo ? "data-sel" : ""}><b>${esc(x.name)}</b> ${repoTag(x.state)} <span class="quiet">${x.last_check.value ? "Last checked " + esc(fmtAgo(d.status ? d.status.generated_at : x.last_check.value, x.last_check.value)) + "." : esc(unknownText(x.last_check.unknown_reason)) + "."} ${x.finds.total == null ? esc(unknownText(x.finds.unknown_reason)) + "." : `<span class="num">${x.finds.total}</span> finds.`}</span></li>`).join("");
  return `<div class="pad"><h2>${r.totals.repositories} repositories</h2><ul class="plain">${items}</ul></div>`;
}

function rules(d) {
  const found = new Map((d.status && d.status.totals.by_kind || []).map((k) => [k.kind, k.count]));
  const known = d.status && d.status.totals.unknown_reason == null;
  const pl = d.rules.private_list;
  const items = d.rules.checks.map((c) => `<li><b>${esc(KIND[c.id])}.</b> ${esc(c.text)} ${!known ? "" : found.has(c.id) ? `<span class="tag leak">${shape("leak")}<span class="num">${found.get(c.id)}</span> found</span>` : `<span class="quiet">${esc(noneWord(d))}.</span>`}</li>`).join("");
  return `<div class="pad"><h2>Rules it checks</h2><p class="quiet">${pl.state === "in_use" ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use. Private words and names are not checked." : esc(unknownText(pl.unknown_reason))}</p><ol class="plain">${items}</ol></div>`;
}

export function window(d, ui) {
  const tab = (id, label) => `<button data-go="${id}" ${ui.view === id ? 'aria-current="page"' : ""}>${label}</button>`;
  const body = ui.view === "repos" ? repos(d, ui) : ui.view === "rules" ? rules(d) : home(d);
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span><nav class="seg" aria-label="Views">${tab("home", "Home")}${tab("repos", "Repositories")}${tab("rules", "Rules")}</nav><span class="spacer"></span>${statusPill(d)}<span class="check">${checkControl(d, ui)}</span></header><main class="body scroll">${body}</main>`;
}

export function menuPanel(d, ui) {
  const s = sayHeadline(d), ago = lastCheckAgo(d);
  const open = d.status ? d.status.open_leaks : [];
  const list = open.map((l) => `<li><button class="mp-row" data-repo="${esc(l.repository)}"><b>${esc(l.repository)}</b><span class="quiet">${esc(KIND[l.kind])}, open ${esc(fmtAge(l.age_ms))}</span></button></li>`).join("");
  return `<div class="mp"><div class="mp-head ${s.tone}"><span class="lead-icon">${menuIcon(d, ui)}</span><b>${esc(s.text)}</b></div>${errorBanner(d)}${list ? `<ul class="mp-list">${list}</ul>` : ""}${ago ? `<p class="quiet mp-last">Last check ${ago}</p>` : ""}<div class="mp-actions">${checkControl(d, ui)}</div></div>`;
}
