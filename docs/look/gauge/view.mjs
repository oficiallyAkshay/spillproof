// Gauge: the menu bar item is the product. One calm sentence, one cell for each repository,
// and one line of finds over the checks. The window is the detail of what the menu bar says.
import { KIND, NEXT_STEP, REPO_STATE, SCOPE, OUTCOME, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, fmtDuration, unknownText, headline, openLeaksOf, zoneLabel } from "../shared/data.mjs";
import { statusPill, sayHeadline, repoTag, outcomeTag, checkControl, shape, menuIcon, errorBanner, reportLine, nextControl, noneWord, hasUnread } from "../shared/parts.mjs";

export const name = "Gauge";
const SH = { clear: "ok", leak_open: "leak", not_checked: "mute", unreadable: "warn" };
const unk = (r) => `<span class="quiet">${esc(unknownText(r))}</span>`;
// The stop glyph of the shared parts is a square, which the legend gives to the push scope.
// Here a stopped check is two bars, so no outcome glyph is a square.
const PAUSE = `<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2.5" y="2" width="2.6" height="8" rx="1" fill="currentColor"/><rect x="6.9" y="2" width="2.6" height="8" rx="1" fill="currentColor"/></svg>`;
const ORDER = { leak_open: 0, unreadable: 1, not_checked: 2 };
// "Give read access" is a warning, not a leak: it takes the warning colour.
const readStep = () => `<span class="warnstep">${nextControl("grant_read_access")}</span>`;

// In the window the pill in the title bar is the headline, so the window does not say it again:
// its heading is for a screen reader, and only the line under it shows. The panel has no pill,
// so it shows the sentence. Every open leak is named, at most `limit` of them.
function verdict(d, limit, inWindow) {
  const s = sayHeadline(d), st = d.status, h = headline(d);
  if (h.tone === "leak") {
    const shown = limit ? st.open_leaks.slice(0, limit) : st.open_leaks;
    return `<div class="verdict leak">${inWindow ? `<h1 class="eyebrow">Open now</h1>` : `<p class="eyebrow">Open now</p>`}<ul class="leaks">${shown.map((l) => `<li><button class="link" data-repo="${esc(l.repository)}" title="${esc(l.repository)}">${esc(l.repository)}</button> ${nextControl(l.next_step)} <span class="meta quiet nw">${esc(KIND[l.kind])} · open <span class="num">${esc(fmtAge(l.age_ms))}</span></span></li>`).join("")}${shown.length < st.open_leaks.length ? `<li><button class="link" data-go="repos">More in Repositories</button></li>` : ""}</ul></div>`;
  }
  let sub = "";
  if (h.tone === "partial") {
    const named = inWindow && d.repositories ? d.repositories.repositories.filter((r) => r.state === "unreadable") : [];
    sub = `<p>${h.unread ? `<span class="num">${h.unread}</span> could not be read. ` : ""}${h.unchecked ? `<span class="num">${h.unchecked}</span> not checked yet.` : ""}</p>`
      + (named.length ? `<ul class="leaks">${named.map((r) => `<li><button class="link" data-repo="${esc(r.name)}" title="${esc(r.name)}">${esc(r.name)}</button> ${readStep()}</li>`).join("")}</ul>` : "");
  }
  else if (h.tone === "unknown") sub = d.error ? errorBanner(d) : `<p class="quiet">Check all now writes the first record.</p>`;
  else if (h.tone === "empty") sub = `<p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p>`;
  else sub = `<p class="quiet">${esc(fmtRange(st.range))}</p>`;
  return `<div class="verdict ${s.tone}"><h1${inWindow ? ' class="sr"' : ""}>${esc(s.text)}</h1>${sub}</div>`;
}

function cells(d, compact) {
  let reps = d.repositories ? d.repositories.repositories : [];
  if (!reps.length) return "";
  // In the small panel only what needs a look is a cell; the clear ones are one engine count.
  const clear = compact ? ((d.repositories.totals.by_state.find((x) => x.state === "clear") || {}).count || 0) : 0;
  let more = false;
  if (compact) { reps = reps.filter((r) => r.state !== "clear").sort((a, b) => (ORDER[a.state] ?? 3) - (ORDER[b.state] ?? 3)); if (reps.length > 6) { reps = reps.slice(0, 6); more = true; } }
  // A repository with an open leak in the status is a leak first, whatever else its row says.
  const leaking = new Set(d.status && d.status.open_leaks ? d.status.open_leaks.map((l) => l.repository) : []);
  const stOf = (r) => (leaking.has(r.name) ? "leak_open" : r.state);
  return `<ul class="cellrow" aria-label="Repositories">${reps.map((r) =>
    `<li><button class="c ${(SH[stOf(r)] || "mute")}" data-repo="${esc(r.name)}" title="${esc(r.name)}: ${esc(REPO_STATE[stOf(r)])}"><span class="g">${shape((SH[stOf(r)] || "mute"))}</span><span class="cn">${esc(r.name)}</span><span class="sr">${esc(REPO_STATE[stOf(r)])}</span></button></li>`).join("")}${more ? `<li><button class="link" data-go="repos">More in Repositories</button></li>` : ""}${clear ? `<li class="quiet clear-n"><span class="num">${clear}</span> clear</li>` : ""}</ul>`;
}

// A line of finds for each check, oldest first, spaced by days. A check with no reading sits in a band
// under the floor with its outcome in words: it never sits on the zero line.
function line(d) {
  const runs = d.runs.runs.slice().reverse();
  const max = Math.max(1, ...runs.map((r) => r.finds.total || 0));
  // True time order and spacing; checks closer than a seventh of the width are pushed apart.
  const t0 = new Date(runs[0].started_at).getTime(), span = Math.max(1, new Date(runs[runs.length - 1].started_at).getTime() - t0);
  const xs = runs.map((r) => (new Date(r.started_at).getTime() - t0) / span);
  const minGap = Math.min(0.14, runs.length > 1 ? 1 / (runs.length - 1) : 1);
  for (let k = 1; k < xs.length; k++) xs[k] = Math.max(xs[k], xs[k - 1] + minGap);
  const top = xs[xs.length - 1] || 1;
  const px = (i) => (runs.length === 1 ? 50 : 6 + (xs[i] / top) * 88);
  const py = (r) => (r.finds.total == null ? -24 : 4 + (r.finds.total / max) * 72);
  let path = "", prev = -2;
  runs.forEach((r, i) => {
    if (r.finds.total == null) return;
    path += `${prev === i - 1 ? "L" : "M"}${px(i).toFixed(2)} ${(100 - py(r)).toFixed(2)} `;
    prev = i;
  });
  const pts = runs.map((r, i) => {
    const known = r.finds.total != null;
    const cls = !known ? "unk" : r.finds.total > 0 ? "hit" : "zero";
    const val = known ? `<span class="num">${r.finds.total}</span>` : `<span class="quiet">${esc(OUTCOME[r.outcome])}</span>`;
    const tip = `${fmtDay(r.started_at)} ${fmtClock(r.started_at)}. ${OUTCOME[r.outcome]}. ${SCOPE[r.scope]}${r.duration_ms.value != null ? `. Took ${fmtDuration(r.duration_ms.value)}` : ""}${known ? "" : `. ${unknownText(r.finds.unknown_reason)}`}`;
    return `${known ? `<span class="stem" style="left:${px(i)}%;height:${py(r) - 4}%"></span>` : ""}<span class="pt ${cls} o-${r.outcome} s-${r.scope}" style="left:${px(i)}%;bottom:${py(r)}%" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}">${known ? "<i></i>" : `<b class="oi">${r.outcome === "stopped" ? PAUSE : shape(({ failed: "fail", running: "run" })[r.outcome] || "mute")}</b>`}<span class="pv">${val}</span></span>`;
  }).join("");
  // A time label is drawn only where it clears the one before it (labels are about 60 px wide; 9 percent
  // of the narrowest window plot is about 68 px). On a phone only the labels 20 percent apart stay.
  // The date sits on the first label of each day; every clock time stays in the point's detail.
  let lastX = -Infinity, lastMajorX = -Infinity, lastDay = null, lastMajorDay = null;
  const ticks = runs.map((r, i) => {
    const x = px(i);
    if (x - lastX < 9) return "";
    const major = x - lastMajorX >= 20, day = fmtDay(r.started_at);
    const date = day !== lastDay ? `<span class="td">${esc(day)}</span>` : major && day !== lastMajorDay ? `<span class="td ph-only">${esc(day)}</span>` : "";
    lastX = x; lastDay = day;
    if (major) { lastMajorX = x; lastMajorDay = day; }
    return `<span class="tick num${major ? "" : " minor"}" style="left:${x}%">${date}<span class="quiet">${esc(fmtClock(r.started_at))}</span></span>`;
  }).join("");
  const more = d.runs.page.total > d.runs.page.size ? `<p class="quiet cover"><span class="num">${d.runs.page.total}</span> checks on record, the latest are shown.</p>` : "";
  return { html: `<div class="line" role="img" aria-label="Leaks found by each check, oldest first. Focus or hover a point for its details.">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="96" x2="100" y2="96" class="floor"/></svg>${pts}</div>
    <div class="ticks">${ticks}</div><p class="quiet legend">${[["full_check", "Large mark: all repositories"], ["one_repository", "Small mark: one repository"], ["push_screen", "Square mark: before a push"]].filter(([k]) => runs.some((r) => r.scope === k)).map((x) => x[1]).join(". ")}.</p>${more}`, zone: zoneLabel(runs[0].started_at) };
}

function home(d) {
  const st = d.status, known = st && ["yes", "no"].includes(st.leaking_now.state), t = known ? st.totals : null;
  const none = d.repositories && d.repositories.totals.repositories === 0;
  let chartBlock = "";
  if (known && !none && d.runs && d.runs.runs.length) { const c = line(d); chartBlock = `<section class="sec"><h2>Leaks found in each check <span class="quiet zone">Times in ${esc(c.zone)}</span></h2>${c.html}</section>`; }
  else if (known && !none) chartBlock = `<section class="sec"><p class="empty-note">No checks yet. Check all now runs the first one.</p></section>`;
  const stats = t && !none ? `<div class="bigstats" aria-label="Totals for ${esc(fmtRange(st.range))}">
      ${d.repositories ? `<div><b class="num">${d.repositories.totals.repositories}</b><span>${d.repositories.totals.repositories === 1 ? "repository watched" : "repositories watched"}</span></div>` : ""}
      <div><b class="num">${t.runs}</b><span>${t.runs === 1 ? "check" : "checks"}</span></div><div><b class="num">${t.repositories_checked}</b><span>${t.repositories_checked === 1 ? "repository check" : "repository checks"}</span></div><div><b class="num">${t.leaks_found}</b><span>${hasUnread(d) ? "leaks found in the repositories read" : t.leaks_found === 1 ? "leak found" : "leaks found"}</span></div>
      <p class="quiet range">${esc(fmtRange(st.range))}${t.by_kind.length ? `. Found: ${t.by_kind.map((k) => `${esc(KIND[k.kind])} <span class="num">${k.count}</span>`).join(", ")}` : ""}</p></div>` : "";
  return `<div class="pane">${verdict(d, 5, true)}${reportLine(d)}${chartBlock}${stats}</div>`;
}

function repos(d, ui) {
  const reps = d.repositories ? d.repositories.repositories : [];
  if (!d.repositories && d.error) return `<div class="pane"><h1 class="plain">Repositories</h1>${errorBanner(d)}</div>`;
  if (!reps.length) return `<div class="pane"><div class="verdict empty"><h1>Nothing is watched yet</h1><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div></div>`;
  const rows = reps.map((r) => {
    const leaks = openLeaksOf(d, r.name);
    const step = leaks.length ? leaks.map((l) => nextControl(l.next_step)).join("<br>") : r.state === "unreadable" ? readStep() : "";
    // The state tag says "Cannot read" or "Not checked yet" once; the cells of the same fact stay blank.
    const same = (reason) => unknownText(reason) === REPO_STATE[r.state];
    return `<tr ${r.name === ui.repo ? 'class="sel" data-sel aria-current="true"' : ""}><td><b class="rn">${esc(r.name)}</b></td><td>${repoTag(r.state)}</td>
      <td class="num quiet nw">${r.last_check.value ? esc(fmtAgo(d.status ? d.status.generated_at : r.last_check.value, r.last_check.value)) : same(r.last_check.unknown_reason) ? "" : unk(r.last_check.unknown_reason)}</td>
      <td class="nw">${r.finds.total == null ? (same(r.finds.unknown_reason) ? "" : unk(r.finds.unknown_reason)) : `<span class="num">${r.finds.total}</span>${r.finds.by_kind.length ? ` <span class="quiet">${r.finds.by_kind.map((k) => `${esc(KIND[k.kind])} <span class="num">${k.count}</span>`).join(", ")}</span>` : ""}`}</td>
      <td>${step}</td></tr>`;
  }).join("");
  return `<div class="pane"><h1 class="plain">Repositories <span class="quiet num cnt">${d.repositories.totals.repositories}</span></h1>
    <table class="tbl"><thead><tr><th>Name</th><th>State</th><th>Checked</th><th>Leaks found</th><th>Next step</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function rules(d) {
  const found = new Map((d.status && d.status.totals.by_kind || []).map((k) => [k.kind, k.count]));
  const known = d.status && d.status.totals.unknown_reason == null;
  const pl = d.rules.private_list;
  const empty = headline(d).tone === "empty";
  const partial = hasUnread(d) || headline(d).tone === "unknown" || empty;
  const mark = (c) => (known && found.has(c.id) ? "leak" : partial ? "mute" : "ok");
  const items = d.rules.checks.map((c) => `<li class="ru"><span class="g ${mark(c)}">${shape(mark(c))}</span><div><b>${esc(KIND[c.id])}</b><div class="quiet">${esc(c.text)}</div></div>
    <span class="ru-n">${!known ? "" : found.has(c.id) ? `<span class="tag leak">${shape("leak")}<span class="num">${found.get(c.id)}</span> found</span>` : `<span class="quiet">${esc(empty ? unknownText("not_checked") : noneWord(d))}</span>`}</span></li>`).join("");
  const plOn = pl.state === "in_use";
  return `<div class="pane"><h1 class="plain">Rules</h1>
    ${known ? "" : `<p class="quiet">Found counts: ${esc(unknownText(d.status ? d.status.totals.unknown_reason : "engine_unavailable")).toLowerCase()}.</p>`}<p class="plnote ${plOn ? "on" : "off"}"><span class="g ${plOn && known ? "ok" : "mute"}">${shape(plOn && known ? "ok" : "mute")}</span>${plOn ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use. Private words and names are not checked." : esc(unknownText(pl.unknown_reason))}</p>
    <ul class="ru-list">${items}</ul></div>`;
}

export function window(d, ui) {
  const tab = (id, label) => `<button data-go="${id}" ${ui.view === id ? 'aria-current="page"' : ""}>${label}</button>`;
  const body = ui.view === "repos" ? repos(d, ui) : ui.view === "rules" ? rules(d) : home(d);
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span><span class="spacer"></span>
      <nav class="seg" aria-label="Views">${tab("home", "Home")}${tab("repos", "Repositories")}${tab("rules", "Rules")}</nav><span class="spacer"></span>${statusPill(d)}</header>
    <main class="body scroll">${body}</main>
    <footer class="actionbar"><span class="check">${checkControl(d, ui)}</span></footer>`;
}

export function menuPanel(d, ui) {
  return `<div class="mp"><div class="mp-top"><span class="lead-icon">${menuIcon(d, ui)}</span><span class="mp-app">Spillproof</span></div>
    ${verdict(d, 3)}${cells(d, true)}<div class="mp-actions">${checkControl(d, ui)}</div></div>`;
}
