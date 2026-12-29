import { fmtAgo, REPO_STATE, OUTCOME, NEXT_STEP, HOWTO, esc, isRunning, liveReport, headline, unknownText, fmtClock, fmtDay } from "./data.mjs";

let busy = false;
export const setBusy = (b) => { busy = b; };

const SHAPE = {
  leak: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1l5 9.5H1z" fill="currentColor"/></svg>`,
  ok: `<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="currentColor"/><path d="M3.6 6.2l1.8 1.8 3-3.4" fill="none" stroke="var(--win)" stroke-width="1.4"/></svg>`,
  warn: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1l5 5-5 5-5-5z" fill="currentColor"/></svg>`,
  mute: `<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`,
  run: `<svg viewBox="0 0 12 12" aria-hidden="true" class="spin"><circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="6 4"/></svg>`,
  stop: `<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="2" width="8" height="8" rx="1.5" fill="currentColor"/></svg>`,
  fail: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
};
export const shape = (k) => SHAPE[k];
const tag = (cls, icon, text) => `<span class="tag ${cls}">${SHAPE[icon]}${esc(text)}</span>`;

const REPO_TAG = { clear: ["ok", "ok"], leak_open: ["leak", "leak"], not_checked: ["mute", "mute"], unreadable: ["warn", "warn"] };
export const repoTag = (state) => { const t = REPO_TAG[state] || ["mute", "warn"]; return tag(t[0], t[1], REPO_STATE[state]); };
const OUT_TAG = { clear: ["ok", "ok"], leaks_found: ["leak", "leak"], failed: ["warn", "fail"], stopped: ["mute", "stop"], running: ["mute", "run"] };
export const outcomeTag = (o) => { const t = OUT_TAG[o] || ["mute", "warn"]; return tag(t[0], t[1], OUTCOME[o]); };

// The one place "Check all now" is drawn, so every direction has the same behaviour.
export function checkControl(d, ui) {
  if (d.error) return `<button class="btn primary" data-action="retry">Try again</button>`;
  const none = d.repositories && d.repositories.totals.repositories === 0;
  if (isRunning(d, ui)) {
    const r = liveReport(d, ui);
    const progress = r ? `Checking ${r.repositories_checked} of ${r.repositories_total}` : "Checking";
    return `<span class="check-live" role="status">${SHAPE.run}<span class="num">${esc(progress)}</span></span>
            <button class="btn" data-action="stop">Stop</button>`;
  }
  const note = ui.stopped && d.actions.stop ? `<span class="quiet" role="status">${esc(cap(d.actions.stop.result.replace(/_/g, " ")))}</span>` : "";
  return `${note}<button class="btn primary" data-action="check" ${none ? "disabled" : ""}>Check all now</button>`;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// A sentence that is true in every state, built from the engine's own counts.
export function sayHeadline(d) {
  const h = headline(d);
  switch (h.tone) {
    case "leak": return { tone: "leak", text: `${h.open} ${h.open === 1 ? "leak is" : "leaks are"} open` };
    case "unknown": return { tone: "unknown", text: unknownText(h.reason) };
    case "empty": return { tone: "empty", text: "Nothing is watched yet" };
    case "partial": return { tone: "partial", text: "Nothing open, but not every repository was read" };
    default: return { tone: "clear", text: "No leaks open" };
  }
}

// The menu bar icon: its shape tells the state, so colour is never the only sign.
// A running check adds a ring in the corner; it never hides what is open.
export function menuIcon(d, ui2) {
  const h = headline(d);
  const run = isRunning(d, ui2);
  let mark;
  if (h.tone === "leak") mark = `<path d="M9 5.6v4.2M9 12.2v.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
  else if (h.tone === "unknown" || h.tone === "partial") mark = `<path d="M7.2 7.4c.2-1.2 1-1.8 1.9-1.8 1 0 1.8.6 1.8 1.6 0 1.5-1.8 1.4-1.8 3M9 12.4v.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
  else if (h.tone === "empty") mark = "";
  else mark = `<path d="M6.2 9.2l2 2 3.8-4.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
  const shield = `<path d="M9 1.6c3.6 0 6 1 6 1v6.4c0 3.4-3 5.5-6 6.9-3-1.4-6-3.5-6-6.9V2.6s2.4-1 6-1z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"${h.tone === "empty" ? ' stroke-dasharray="3 2"' : ""}/>`;
  const shape2 = h.tone === "leak" ? `<path d="M9 1.8L16.4 15H1.6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>` : shield;
  const ring = run ? `<circle cx="14.2" cy="14.2" r="3.4" fill="var(--menubar)" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 2" class="spin"/>` : "";
  return `<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">${shape2}${mark}${ring}</svg>`;
}

export function iconLabel(d, ui2) {
  const h = headline(d);
  const base = h.tone === "leak" ? `Spillproof, ${h.open} ${h.open === 1 ? "leak" : "leaks"} open`
    : h.tone === "unknown" ? `Spillproof, ${unknownText(h.reason).toLowerCase()}`
    : h.tone === "partial" ? "Spillproof, not every repository was read"
    : h.tone === "empty" ? "Spillproof, no repositories watched" : "Spillproof, nothing open";
  return isRunning(d, ui2) ? `${base}, checking now` : base;
}

// The number of open leaks beside the icon (a fact of the menu bar in the contract).
export function openBadge(d) {
  const n = d.status && d.status.totals.open_now;
  return n ? `<span class="mb-n num">${n}</span>` : "";
}

// One sentence from the engine when the engine does not answer.
export function errorBanner(d) {
  if (!d.error) return "";
  return `<div class="note warn" role="alert"><b>${esc(d.error.error.sentence)}</b> ${esc(d.error.error.next_step)}</div>`;
}

// What the last finished or failed check found, from the report of the contract.
// One source for "last check": the finish time of the report. The clock time sits in the tooltip.
export function lastCheckAgo(d) {
  const r = d.report;
  if (!r || r.state === "running" || !r.finished_at.value || !d.status) return "";
  return `<time title="${esc(fmtDay(r.finished_at.value))}, ${esc(fmtClock(r.finished_at.value))}">${esc(fmtAgo(d.status.generated_at, r.finished_at.value))}</time>`;
}
export function reportLine(d) {
  const r = d.report;
  if (!r || r.state === "running" || r.repositories_total === 0) return "";
  const checked = `<span class="num">${r.repositories_checked}</span> of <span class="num">${r.repositories_total}</span> repositories checked`;
  const unread = r.repositories_unreadable ? `, <span class="num">${r.repositories_unreadable}</span> of them not readable` : "";
  const found = r.totals.total == null ? "" : r.totals.total > 0 ? `, <span class="num">${r.totals.total}</span> ${r.totals.total === 1 ? "leak" : "leaks"} found` : r.repositories_unreadable ? "" : ", nothing found";
  return `<p class="report quiet">${r.state === "failed" ? "Last check failed" : "Last check"} ${lastCheckAgo(d)}: ${checked}${unread}${found}.</p>`;
}

// What to do about one open leak: the step opens a short how-to, and a way to check again.
export function nextControl(step) {
  const again = `<button class="btn small" data-action="check" ${busy ? "disabled" : ""}>${step === "rerun_check" ? "Run the check again" : "Check again"}</button>`;
  if (step === "rerun_check") return again;
  return `<details class="step"><summary><span class="next">${esc(NEXT_STEP[step])}</span></summary><div class="howto-box"><p class="howto">${esc(HOWTO[step] || "")}</p>${again}</div></details>`;
}

// "None found" is only true for the repositories that were read.
export function hasUnread(d) {
  const by = d.repositories ? d.repositories.totals.by_state : [];
  return by.some((x) => (x.state === "unreadable" || x.state === "not_checked") && x.count > 0);
}
export function noneWord(d) {
  return hasUnread(d) ? "None in the repositories read" : "None found";
}

// A short status mark for a toolbar: shape and words together.
export function statusPill(d) {
  const h = headline(d);
  const map = {
    leak: ["leak", "leak", `${h.open} open`],
    clear: ["ok", "ok", "No leaks open"],
    partial: ["warn", "warn", "Not every repository read"],
    unknown: ["mute", "mute", d.error ? "Engine not running" : unknownText(h.reason)],
    empty: ["mute", "mute", "Nothing watched"],
  }[h.tone];
  return `<span class="pill ${map[0]}" role="status">${SHAPE[map[1]]}<span>${esc(map[2])}</span></span>`;
}

// The history of the checks as a chart: one column for each check, oldest on the left, the height
// is the number of finds. A failed, stopped, running or unknown check is a column of its own shape
// with its word, never a bar of height zero. The legend names every kind that is drawn.
export function runChart(d, opts = {}) {
  const runs = d.runs ? d.runs.runs.slice().reverse() : [];
  if (!runs.length) return `<p class="quiet">No checks yet. Check all now runs the first one.</p>`;
  const max = Math.max(1, ...runs.map((r) => r.finds.total || 0));
  const kinds = [...new Set(runs.map((r) => r.outcome))];
  const unreadNote = d.report && d.report.state !== "running" && d.report.repositories_unreadable > 0;
  const cols = runs.map((r, i) => {
    const n = r.finds.total, h = n ? Math.max(14, Math.round((n / max) * 96)) : 0;
    let mark, body;
    if (r.outcome === "leaks_found") { mark = `<span class="rc-v leak">${SHAPE.leak}<span class="num">${n}</span></span>`; body = `<span class="rc-bar leak" style="height:${h}px"></span>`; }
    else if (r.outcome === "clear" && unreadNote && i === runs.length - 1) { mark = `<span class="rc-v warn">${SHAPE.warn}<span>Clear, ${d.report.repositories_unreadable} not read</span></span>`; body = `<span class="rc-bar gap warn" style="height:30px"></span>`; }
    else if (r.outcome === "clear") { mark = n == null ? `<span class="rc-v mute">${SHAPE.mute}<span>${esc(unknownText(r.finds.unknown_reason))}</span></span>` : `<span class="rc-v ok">${SHAPE.ok}<span class="num">${n}</span></span>`; body = `<span class="rc-bar ok" style="height:4px"></span>`; }
    else if (r.outcome === "failed") { mark = `<span class="rc-v warn">${SHAPE.fail}<span>Failed</span></span>`; body = `<span class="rc-bar gap warn" style="height:44px"></span>`; }
    else if (r.outcome === "stopped") { mark = `<span class="rc-v mute">${SHAPE.stop}<span>Stopped</span></span>`; body = `<span class="rc-bar gap mute" style="height:44px"></span>`; }
    else { mark = `<span class="rc-v mute">${SHAPE.mute}<span>${esc(OUTCOME[r.outcome])}</span></span>`; body = `<span class="rc-bar gap mute" style="height:44px"></span>`; }
    return `<li class="rc-col" title="${esc(fmtDay(r.started_at))} ${esc(fmtClock(r.started_at))}, ${esc(OUTCOME[r.outcome])}${n == null ? "" : ", " + n + (n === 1 ? " find" : " finds")}">${mark}${body}<span class="rc-x num">${esc(fmtDay(r.started_at))}<small>${esc(fmtClock(r.started_at))}</small></span></li>`;
  }).join("");
  const legend = kinds.map((k) => outcomeTag(k)).join(" ");
  const all = d.status ? d.status.totals.runs : d.runs.page.total;
  const first = runs[0].started_at, last = runs[runs.length - 1].started_at;
  const span = fmtDay(first) === fmtDay(last) ? fmtDay(first) : `${fmtDay(first)} to ${fmtDay(last)}`;
  const title = `${opts.label || "Finds in each check"}, ${span}`;
  const note = all > runs.length ? `The latest <span class="num">${runs.length}</span> of <span class="num">${all}</span> checks. The figures count all of them.` : `<span class="num">${runs.length}</span> ${runs.length === 1 ? "check" : "checks"}, all of them.`;
  return `<figure class="rc ${opts.compact ? "compact" : ""}"><figcaption>${esc(title)}</figcaption><p class="rc-note">${note}</p><ol class="rc-plot ${runs.length <= 2 || max <= 1 ? "short" : ""} n${Math.min(runs.length, 9)}">${cols}</ol><div class="rc-legend">${legend}</div></figure>`;
}

// The three figures he asked for, each a number over its words.
export function figures(d) {
  const t = d.status && d.status.totals, reps = d.repositories && d.repositories.totals;
  if (!t || !reps) return "";
  const f = (n, label) => `<div class="fig"><b class="num">${n}</b><span>${esc(label)}</span></div>`;
  return `<div class="figs">${f(t.runs, t.runs === 1 ? "check run" : "checks run")}${f(t.leaks_found, t.leaks_found === 1 ? "leak found in all checks" : "leaks found in all checks")}${f(reps.repositories, reps.repositories === 1 ? "repository watched" : "repositories watched")}</div>`;
}
