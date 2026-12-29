// Board: the repositories are columns of work. Leaking ones sit in the first column with the action
// on the card; what needs a look is second; clear ones are third. History is a thin strip, not the hero.
import { KIND, REPO_STATE, SCOPE, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, unknownText, headline, openLeaksOf } from "../shared/data.mjs";
import { statusPill, sayHeadline, repoTag, outcomeTag, checkControl, shape, errorBanner, reportLine, nextControl, noneWord, lastCheckAgo, menuIcon } from "../shared/parts.mjs";

export const name = "Board";
const COLS = [["leak_open", "Leaking now", "leak"], ["unreadable", "Needs a look", "warn"], ["not_checked", "Not checked yet", "mute"], ["clear", "Clear", "ok"]];

function card(d, r) {
  const l = openLeaksOf(d, r.name)[0];
  return `<li class="bcard ${r.state}"><button class="link" data-repo="${esc(r.name)}">${esc(r.name)}</button>
    ${l ? `<span>${esc(KIND[l.kind])} · open <span class="num">${esc(fmtAge(l.age_ms))}</span></span>${nextControl(l.next_step)}` : `<span class="quiet">${r.last_check.value ? "Checked " + esc(fmtAgo(d.status ? d.status.generated_at : r.last_check.value, r.last_check.value)) : esc(unknownText(r.last_check.unknown_reason))}</span>`}</li>`;
}

function board(d) {
  const reps = d.repositories.repositories;
  return `<div class="cols">${COLS.map(([st, label, tone]) => {
    const list = reps.filter((r) => r.state === st);
    if (!list.length) return "";
    return `<section class="bcol ${tone}"><h2>${label} <span class="num">${list.length}</span></h2><ul>${list.map((r) => card(d, r)).join("")}</ul></section>`;
  }).join("")}</div>`;
}

function history(d) {
  const runs = d.runs ? d.runs.runs : [];
  if (!runs.length) return "";
  const dots = runs.slice().reverse().map((r) => `<li class="dot ${r.outcome}" title="${esc(fmtDay(r.started_at))} ${esc(fmtClock(r.started_at))}, ${esc(SCOPE[r.scope])}, ${r.finds.total == null ? "unknown finds" : r.finds.total + " finds"}"><span class="sr">${esc(fmtDay(r.started_at))}</span></li>`).join("");
  return `<section class="hist"><h2>Last ${runs.length} checks, oldest first</h2><ol class="dots">${dots}</ol></section>`;
}

function home(d) {
  const st = d.status;
  if (d.error && !st) return `<div class="pad">${errorBanner(d)}</div>`;
  if (!st || !["yes", "no"].includes(st.leaking_now.state)) return `<div class="pad"><p class="big">Nothing recorded yet.</p><p class="quiet">Check all now writes the first record.</p></div>`;
  if (!d.repositories || !d.repositories.totals.repositories) return `<div class="pad"><p class="big">Nothing is watched yet.</p><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const t = st.totals;
  return `<div class="pad">${board(d)}${history(d)}<p class="quiet foot">${esc(fmtRange(st.range))}: <span class="num">${t.runs}</span> checks, <span class="num">${t.repositories_checked}</span> repository checks, <span class="num">${t.leaks_found}</span> ${t.leaks_found === 1 ? "leak" : "leaks"} found.</p>${reportLine(d)}</div>`;
}

function repos(d, ui) {
  const r = d.repositories;
  if (!r && d.error) return `<div class="pad">${errorBanner(d)}</div>`;
  if (!r || !r.repositories.length) return `<div class="pad"><p class="big">Nothing is watched yet.</p></div>`;
  const rows = r.repositories.map((x) => `<tr ${x.name === ui.repo ? "data-sel" : ""}><td><b>${esc(x.name)}</b></td><td>${repoTag(x.state)}</td><td class="num quiet">${x.last_check.value ? esc(fmtAgo(d.status ? d.status.generated_at : x.last_check.value, x.last_check.value)) : esc(unknownText(x.last_check.unknown_reason))}</td><td>${x.finds.total == null ? `<span class="quiet">${esc(unknownText(x.finds.unknown_reason))}</span>` : `<span class="num">${x.finds.total}</span>`}</td></tr>`).join("");
  return `<div class="pad"><h2>${r.totals.repositories} repositories</h2><table class="tbl"><thead><tr><th>Name</th><th>State</th><th>Last check</th><th>Finds</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function rules(d) {
  const found = new Map((d.status && d.status.totals.by_kind || []).map((k) => [k.kind, k.count]));
  const known = d.status && d.status.totals.unknown_reason == null;
  const pl = d.rules.private_list;
  const items = d.rules.checks.map((c) => `<tr><td><b>${esc(KIND[c.id])}</b></td><td class="quiet">${esc(c.text)}</td><td>${!known ? "" : found.has(c.id) ? `<span class="tag leak">${shape("leak")}<span class="num">${found.get(c.id)}</span> found</span>` : `<span class="quiet">${esc(noneWord(d))}</span>`}</td></tr>`).join("");
  return `<div class="pad"><h2>Rules</h2><p class="quiet">${pl.state === "in_use" ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use. Private words and names are not checked." : esc(unknownText(pl.unknown_reason))}</p><table class="tbl"><tbody>${items}</tbody></table></div>`;
}

export function window(d, ui) {
  const tab = (id, label) => `<button data-go="${id}" ${ui.view === id ? 'aria-current="page"' : ""}>${label}</button>`;
  const body = ui.view === "repos" ? repos(d, ui) : ui.view === "rules" ? rules(d) : home(d);
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span><nav class="seg" aria-label="Views">${tab("home", "Home")}${tab("repos", "Repositories")}${tab("rules", "Rules")}</nav><span class="spacer"></span>${statusPill(d)}<span class="check">${checkControl(d, ui)}</span></header><main class="body scroll">${body}</main>`;
}

export function menuPanel(d, ui) {
  const s = sayHeadline(d), ago = lastCheckAgo(d);
  const reps = d.repositories ? d.repositories.repositories.filter((r) => r.state !== "clear") : [];
  const list = reps.map((r) => `<li><button class="mp-row" data-repo="${esc(r.name)}"><span>${esc(r.name)}</span>${repoTag(r.state)}</button></li>`).join("");
  return `<div class="mp"><div class="mp-head ${s.tone}"><span class="lead-icon">${menuIcon(d, ui)}</span><b>${esc(s.text)}</b></div>${errorBanner(d)}${list ? `<ul class="mp-list">${list}</ul>` : ""}${ago ? `<p class="quiet mp-last">Last check ${ago}</p>` : ""}<div class="mp-actions">${checkControl(d, ui)}</div></div>`;
}
