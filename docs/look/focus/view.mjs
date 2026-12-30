// Focus: what to do is the spine. Home is the work in order: each open leak under the step that clears it,
// then the checks laid out by day, then what is watched. Repositories and Rules answer the next question.
import { KIND, NEXT_STEP, HOWTO, SCOPE, REPO_STATE, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, fmtDuration, unknownText, headline, openSplit, zoneLabel, dayList, dayId } from "../shared/data.mjs";
import { lastCheckAgo, sayHeadline, outcomeTag, repoTag, checkControl, shape, menuIcon, nextControl, hasUnread } from "../shared/parts.mjs";

export const name = "Focus";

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
  return `<h1 class="f-lead ${s.tone}"><span class="lead-icon">${icon}</span><span>${esc(s.text)}</span></h1>`;
}
const offlineNote = (d) => (d.error ? `<p class="note warn" role="alert">${esc(d.error.error.next_step)}</p>` : "");

// The one thing to do now: a single open item with its step written out, and a small pager when more than one is open.
function items(d) {
  const open = d.status ? d.status.open_leaks : [];
  const list = open.map((l) => ({ repo: l.repository, step: stepFor(d, l), kind: l, un: openSplit(d).unconfirmed.includes(l) }));
  const named = new Set(list.map((x) => x.repo));
  for (const x of d.repositories ? d.repositories.repositories : []) {
    if (named.has(x.name) || !said(x)) continue;
    list.push({ repo: x.name, step: x.state === "not_checked" ? "rerun_check" : "grant_read_access", kind: null, un: false, state: x.state });
  }
  return list;
}
function now(d, ui) {
  const list = items(d);
  if (!list.length) return `<section class="f-now calm"><span class="f-k">Now</span><p class="f-calm">Nothing needs you.</p></section>`;
  const cur = list.find((x) => x.repo === ui.pick) || list[0];
  const pager = list.length > 1 ? `<div class="f-pick" role="group" aria-label="Choose what to look at">${list.map((x) => `<button data-pick="${esc(x.repo)}" aria-pressed="${x === cur}">${esc(x.repo)}</button>`).join("")}</div>` : "";
  const what = cur.kind ? `${esc(KIND[cur.kind.kind])}, open <span class="num">${esc(fmtAge(cur.kind.age_ms))}</span>${cur.un ? `<span class="quiet">. Not confirmed: the last check could not read it.</span>` : ""}` : `<span class="quiet">${esc(REPO_STATE[cur.state])}</span>`;
  return `<section class="f-now ${cur.kind ? "leak" : "warn"}"><div class="f-top"><span class="f-k">Now</span>${pager}</div>
    <h2 class="f-repo"><button class="link" data-repo="${esc(cur.repo)}">${esc(cur.repo)}</button></h2><p class="f-what">${what}</p>
    <p class="f-step"><b>${esc(NEXT_STEP[cur.step])}</b></p><p class="f-how">${esc(HOWTO[cur.step] || "")}</p>
    ${cur.step === "rerun_check" ? "" : `<div>${nextAgain()}</div>`}</section>`;
}
const nextAgain = () => `<button class="btn small" data-action="check">Check again</button>`;

// The fleet as one bar: every repository is in exactly one part, and each part is named with its count.
function fleet(d) {
  const by = d.repositories ? d.repositories.totals.by_state.filter((x) => x.count > 0) : [];
  if (!by.length) return "";
  const order = ["leak_open", "unreadable", "not_checked", "clear"];
  by.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state));
  const cls = { leak_open: "leak", unreadable: "warn", not_checked: "mute", clear: "ok" };
  const seg = by.map((x) => `<i class="f-seg ${cls[x.state] || "mute"}" style="flex:${x.count}" title="${esc(REPO_STATE[x.state])}, ${x.count}"></i>`).join("");
  const leg = by.map((x) => `<li>${repoTag(x.state)}<b class="num">${x.count}</b></li>`).join("");
  return `<section class="f-block"><h2>${d.repositories.totals.repositories === 1 ? "The repository" : "Every repository"} watched</h2><div class="f-bar" role="img" aria-label="Repositories by state">${seg}</div><ul class="f-leg">${leg}</ul></section>`;
}

// The checks on a time line: each at the time it ran, a mark for what it found, stacked when they ran close together.
function runs(d, ui = {}) {
  const list = d.runs.runs.filter((r) => !(ui.stopped && r.outcome === "running")).slice().reverse();
  if (!list.length) return `<section class="f-block"><h2>Checks</h2><p class="quiet">No checks yet. Check all now runs the first one.</p></section>`;
  const t = list.map((r) => new Date(r.started_at).getTime());
  const lo = Math.min(...t), hi = Math.max(...t), span = hi - lo;
  const pos = t.map((x) => (span ? 4 + ((x - lo) / span) * 92 : 50));
  const row = [];
  pos.forEach((p, i) => { let k = 0; while (pos.slice(0, i).some((q, j) => row[j] === k && Math.abs(q - p) < 9)) k++; row[i] = k; });
  const rows = Math.max(...row) + 1;
  const pts = list.map((r, i) => {
    const n = r.finds.total;
    const text = `${fmtDay(r.started_at)} ${fmtClock(r.started_at)}. ${OUT[r.outcome] || "Unknown"}${n == null ? "" : ", " + n + " " + plural(n, "find", "finds")}. ${SCOPE[r.scope]}${r.duration_ms.value != null ? ". Took " + fmtDuration(r.duration_ms.value) : ""}`;
    const label = n != null ? `<b class="num">${n}</b>` : `<span class="quiet">${esc(r.outcome === "running" ? "Now" : r.outcome === "failed" ? "Failed" : "Stopped")}</span>`;
    return `<li class="f-pt ${r.outcome}" tabindex="0" style="left:${pos[i].toFixed(2)}%;top:${row[i] * 34}px" title="${esc(text)}" aria-label="${esc(text)}"><span class="f-dot"></span>${label}</li>`;
  }).join("");
  const first = fmtDay(list[0].started_at), last = fmtDay(list[list.length - 1].started_at);
  const axis = first === last ? `<span>${esc(first)}</span>` : `<span>${esc(first)}</span><span>${esc(last)}</span>`;
  const all = Math.max(d.runs.page.total, d.status && d.status.totals.unknown_reason == null ? d.status.totals.runs : 0);
  const cut = all > list.length ? `Newest <span class="num">${list.length}</span> of <span class="num">${all}</span> checks. The number on a mark is its finds.` : `All <span class="num">${list.length}</span> ${plural(list.length, "check", "checks")}. The number on a mark is its finds.`;
  const kinds = [...new Set(list.map((r) => r.outcome))].map((o) => outcomeTag(o)).join(" ");
  return `<section class="f-block"><h2>Checks <span class="quiet zone">Times in ${esc(zoneLabel(list[0].started_at))}</span></h2><div class="f-time" style="height:${rows * 34 + 18}px"><ol aria-label="Checks by time">${pts}</ol></div><div class="f-axis">${axis}</div><div class="f-leg2">${kinds}</div><p class="quiet f-cover">${cut}</p></section>`;
}

function facts(d) {
  const st = d.status, t = st.totals, ok = t.unknown_reason == null;
  return `<p class="f-facts">${d.repositories ? `<span><b class="num">${d.repositories.totals.repositories}</b> ${plural(d.repositories.totals.repositories, "repository", "repositories")} watched</span>` : ""}${ok ? `<span><b class="num">${t.runs}</b> ${plural(t.runs, "check", "checks")}</span><span><b class="num">${t.leaks_found}</b> ${plural(t.leaks_found, "leak", "leaks")} found</span>` : `<span class="quiet">${esc(unknownText(t.unknown_reason))}</span>`}<span class="quiet">${esc(fmtRange(st.range))}</span></p>`;
}
function reportLine(d) {
  const r = d.report;
  if (!r || r.state === "running" || r.repositories_total === 0 || !reportHeld(d)) return "";
  const found = r.totals.total == null ? "" : r.totals.total > 0 ? ` It found <span class="num">${r.totals.total}</span> ${plural(r.totals.total, "leak", "leaks")}.` : r.repositories_unreadable ? "" : " It found nothing.";
  return `<p class="quiet f-report">${r.state === "failed" ? "The last check failed" : "Last check"} ${lastCheckAgo(d)}.${found}</p>`;
}

function home(d, ui) {
  const st = d.status;
  if (d.error && !st) return `<div class="f-page">${lead(d)}${offlineNote(d)}</div>`;
  if (!st || !["yes", "no"].includes(st.leaking_now.state)) {
    const first = !st || (st.leaking_now.unknown_reason || "no_record") === "no_record";
    return `<div class="f-page">${lead(d)}${first ? `<p class="f-big">Check all now writes the first record.</p>` : ""}${d.repositories && d.repositories.repositories.length ? `<section class="f-block"><h2>Watched</h2><ul class="f-watch">${d.repositories.repositories.map((x) => `<li><button class="link" data-repo="${esc(x.name)}">${esc(x.name)}</button>${repoTag(x.state)}</li>`).join("")}</ul></section>` : ""}</div>`;
  }
  if (noRepos(d)) return `<div class="f-page">${lead(d)}<p class="f-big">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const clear = !st.open_leaks.length && headline(d).tone === "clear";
  return `<div class="f-page">${lead(d)}${facts(d)}${now(d, ui)}${fleet(d)}${runs(d, ui)}${reportLine(d)}</div>`;
}

// Repositories: a state switch with its counts, then one repository opened as a short account of what happened and what to do.
function repos(d, ui) {
  const r = d.repositories;
  if (!r && d.error) return `<div class="f-page">${lead(d)}${offlineNote(d)}</div>`;
  if (!r || !r.repositories.length) return `<div class="f-page"><h1 class="f-lead empty"><span class="lead-icon">${shape("mute")}</span><span>Nothing is watched yet</span></h1><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const rep = d.report && d.report.state !== "running" ? d.report : null;
  const inLast = (x) => rep && x.last_check.value && new Date(x.last_check.value) >= new Date(rep.started_at);
  const openBy = new Map(((d.status && d.status.open_leaks) || []).map((l) => [l.repository, l]));
  const order = ["leak_open", "unreadable", "not_checked", "clear"];
  const states = order.filter((st) => r.repositories.some((x) => x.state === st));
  const odd = r.repositories.filter((x) => !order.includes(x.state));
  const filt = states.includes(ui.filter) ? ui.filter : states[0] || "all";
  const shown = r.repositories.filter((x) => x.state === filt);
  const sw = states.map((st) => `<button data-filter="${st}" aria-pressed="${st === filt}">${esc(REPO_STATE[st])} <b class="num">${r.repositories.filter((x) => x.state === st).length}</b></button>`).join("");
  const dossier = (x) => {
    const l = openBy.get(x.name);
    const when = said(x) && !x.last_check.value ? "" : inLast(x) ? "In the last check" : x.last_check.value ? "Checked " + fmtAgo(d.status ? d.status.generated_at : x.last_check.value, x.last_check.value) : unknownText(x.last_check.unknown_reason);
    const finds = x.finds.total == null ? (said(x) ? "" : esc(unknownText(x.finds.unknown_reason))) : x.finds.total === 0 ? "No finds" : x.finds.by_kind.map((k) => `${esc(KIND[k.kind])} <span class="num">${k.count}</span>`).join(", ");
    const step = l ? nextControl(stepFor(d, l)) : x.state === "not_checked" ? nextControl("rerun_check") : x.state === "unreadable" ? `<span class="quiet">Give Spillproof read access, then check again.</span>` : "";
    const open = l ? `${esc(KIND[l.kind])}, open <span class="num">${esc(fmtAge(l.age_ms))}</span>${said(x) ? " (not confirmed)" : ""}` : "";
    const sel = x.name === ui.repo;
    const facts = [["Open", open], ["Finds", finds], ["Last check", when]].filter((f) => f[1]);
    return `<article class="f-dos${sel ? " sel" : ""}" ${sel ? 'data-sel aria-current="true"' : ""}><h2>${esc(x.name)}</h2>${facts.length ? `<dl>${facts.map((f) => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join("")}</dl>` : ""}${step ? `<div class="f-dstep">${step}</div>` : ""}</article>`;
  };
  const extra = odd.length ? `<p class="quiet">${odd.length} ${odd.length === 1 ? "repository has" : "repositories have"} a state this page does not know.</p>` : "";
  return `<div class="f-page"><h1 class="f-lead plain">Repositories</h1><div class="f-sw" role="group" aria-label="Show by state">${sw}</div><div class="f-doss">${shown.map(dossier).join("")}</div>${extra}</div>`;
}

// Rules: the kinds of leak, ranked by how many each found, as bars; a kind that found none has no bar.
function rules(d) {
  const found = new Map((d.status && d.status.totals.by_kind || []).map((k) => [k.kind, k.count]));
  const known = d.status && d.status.totals.unknown_reason == null;
  const never = known && d.status.totals.runs === 0;
  const checks = d.rules.checks.slice().sort((a, b) => (found.get(b.id) || 0) - (found.get(a.id) || 0));
  const max = Math.max(1, ...checks.map((c) => found.get(c.id) || 0));
  const items = checks.map((c) => {
    const n = found.get(c.id);
    const tail = !known ? "" : never ? `<span class="quiet">Not checked yet</span>` : n ? `<span class="f-bar2"><i style="width:${Math.max(6, Math.round((n / max) * 100))}%"></i></span><b class="num">${n}</b>` : `<span class="quiet">None found</span>`;
    return `<li class="f-rule"><div class="f-rn"><b>${esc(KIND[c.id])}</b><span class="f-rb">${tail}</span></div><p class="quiet">${esc(c.text)}</p></li>`;
  }).join("");
  const pl = d.rules.private_list;
  const plText = pl.state === "in_use" ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use. Private words and names are not checked." : `Private list: ${unknownText(pl.unknown_reason).toLowerCase()}.`;
  const readNote = known && hasUnread(d) ? " Counts are for the repositories read." : "";
  return `<div class="f-page"><h1 class="f-lead plain">What Spillproof looks for</h1><ol class="f-rules">${items}</ol><p class="f-pl ${pl.state === "in_use" ? "" : "quiet"}">${esc(plText)}${readNote}${known ? "" : ` Found counts: ${esc(unknownText(d.status ? d.status.totals.unknown_reason : "engine_unavailable")).toLowerCase()}.`}</p></div>`;
}

export function window(d, ui) {
  const tab = (id, label) => `<button data-go="${id}" ${ui.view === id ? 'aria-current="page"' : ""}>${label}</button>`;
  const body = ui.view === "repos" ? repos(d, ui) : ui.view === "rules" ? rules(d) : home(d, ui);
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span>
      <nav class="seg" aria-label="Views">${tab("home", "Home")}${tab("repos", "Repositories")}${tab("rules", "Rules")}</nav>
      <span class="spacer"></span><span class="check">${checkControl(d, ui)}</span></header>
    <main class="body scroll">${body}</main>`;
}

const fleetMini = (d) => { const f = fleet(d); return f ? f.replace(/<h2>.*?<\/h2>/, "").replace("f-block", "f-block mini") : ""; };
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
    ${fleetMini(d)}${ago ? `<p class="quiet mp-last">Last check ${ago}</p>` : ""}
    <div class="mp-actions">${noRepos(d) ? `<span class="quiet">Put the pre-push hook in a repository.</span>` : checkControl(d, ui)}<button class="btn" data-go="home" data-menu>Open Spillproof</button></div></div>`;
}
