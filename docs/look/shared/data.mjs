// One place that reads the contract samples. No number of the page is typed here:
// every number comes from a sample through a contract field.
export const SAMPLE_ROOT = new URL("../../../contract/samples/", import.meta.url);

// Each look state is a set of sample files, one per part of the contract.
export const STATES = {
  full: { label: "Full", status: "full", repositories: "full", runs: "full", rules: "full", report: "full" },
  thin: { label: "Thin", status: "thin", repositories: "thin", runs: "thin", rules: "thin", report: "thin" },
  empty: { label: "Empty", status: "empty", repositories: "empty", runs: "empty", rules: "no-list", report: "empty" },
  clear: { label: "All clear", status: "all-clear", repositories: "all-clear", runs: "all-clear", rules: "full", report: "all-clear" },
  leak: { label: "Leak open", status: "leak-open", repositories: "leak-open", runs: "leak-open", rules: "full", report: "leak-open" },
  norecord: { label: "No record", status: "no-record", repositories: "no-record", runs: "empty", rules: "full", report: null },
  unread: { label: "One not read", status: "all-clear", repositories: "unreadable-repo", runs: "all-clear", rules: "full", report: "unreadable-repo" },
  offline: { label: "Engine off", status: null, repositories: null, runs: null, rules: "full", report: null, error: "engine_unavailable" },
  running: { label: "Check runs", status: "full", repositories: "full", runs: "full", rules: "full", report: "no-record" },
};

export const ACTIONS = { start: "start-response", stop: "stop-response" };

export async function loadState(name, readJson) {
  const s = STATES[name] || STATES.full;
  const get = (part, file) => (file ? readJson(`${part}/${file}.json`) : Promise.resolve(null));
  const [status, repositories, runs, rules, report, live, start, stop, error] = await Promise.all([
    get("status", s.status), get("repositories", s.repositories), get("runs", s.runs),
    get("rules", s.rules), get("report", s.report), get("report", STATES.running.report),
    get("actions", ACTIONS.start), get("actions", ACTIONS.stop), get("error", s.error),
  ]);
  // A "running" row in the history with no running check is stale: the report says the check is over.
  const runsNow = runs && !(report && report.state === "running") ? { ...runs, runs: runs.runs.filter((r) => r.outcome !== "running") } : runs;
  return { name, status, repositories, runs: runsNow, rules, report, live, error, actions: { start, stop } };
}

export async function readJsonFromWeb(path) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(new URL(path, SAMPLE_ROOT));
      if (!res.ok) throw new Error(`sample ${path} not found`);
      return await res.json();
    } catch (e) { last = e; }
  }
  throw last;
}

// ---- plain words for the closed lists of the contract ----
// A value this app does not know reads "Unknown", never a blank, a crash or "clear".
const words = (map) => new Proxy(map, { get: (m, k) => (typeof k === "string" && !(k in m) && k !== "then" ? "Unknown" : m[k]) });
export const KIND = words({
  old_history: "Older commits", private_word: "Private word", repo_name: "Private repository name",
  key: "Key or token", address: "Private address", contact: "Contact detail", file: "File to keep private",
});
export const NEXT_STEP = words({
  remove_from_tree: "Remove it from the files", rewrite_history: "Rewrite the history",
  rotate_secret: "Replace the secret", rerun_check: "Run the check again", grant_read_access: "Give read access",
});
export const REPO_STATE = words({ clear: "Clear", leak_open: "Leak open", not_checked: "Not checked yet", unreadable: "Cannot read" });
export const OUTCOME = words({ clear: "Clear", leaks_found: "Leaks found", failed: "Failed", stopped: "Stopped", running: "Checking" });
export const SCOPE = words({ full_check: "All repositories", one_repository: "One repository", push_screen: "Before a push" });
export const UNKNOWN = {
  no_record: "Nothing recorded yet", not_checked: "Not checked yet", unreadable: "Cannot read",
  engine_unavailable: "Engine not running", check_running: "Checking now",
};

// ---- formatting only: no totals are made here ----
const MIN = 60000, HOUR = 3600000, DAY = 86400000;
export function fmtAge(ms) {
  if (ms == null) return "";
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / MIN))} min`;
  if (ms < 3 * HOUR) { const h = Math.floor(ms / HOUR), m = Math.floor((ms % HOUR) / MIN); return m ? `${h} h ${m} min` : `${h} h`; }
  if (ms < DAY) return `${Math.floor(ms / HOUR)} h`;
  return `${Math.floor(ms / DAY)} d`;
}
export function fmtDuration(ms) {
  if (ms == null) return "";
  if (ms < 1000) return `${ms} ms`;
  if (ms < MIN) return `${Math.round(ms / 1000)} s`;
  return `${Math.floor(ms / MIN)} min ${Math.round((ms % MIN) / 1000)} s`;
}
const timeKey = (iso) => new Date(iso).toLocaleDateString("en-CA");
export function fmtDay(iso) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
export function fmtClock(iso) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
// The zone is said once on a screen, not on every time.
export function zoneLabel(iso) {
  const part = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" }).formatToParts(new Date(iso)).find((x) => x.type === "timeZoneName");
  return part ? part.value : "";
}
// Days between two checks, for spacing only (never shown).
export function dayGap(aIso, bIso) {
  return Math.round((new Date(timeKey(bIso)) - new Date(timeKey(aIso))) / DAY);
}
export function fmtAgo(nowIso, iso) {
  return `${fmtAge(Math.max(0, new Date(nowIso) - new Date(iso)))} ago`;
}
export function fmtRange(range) {
  return range ? `${fmtDay(range.from)} to ${fmtDay(range.to)}` : "";
}
export const unknownText = (r) => UNKNOWN[r] || "Unknown";
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// An open leak in a repository the last check could not read (or has not checked) is not confirmed:
// the page counts it apart and never as an open leak.
export function openSplit(d) {
  const open = d.status ? d.status.open_leaks : [];
  const state = (n) => { const r = d.repositories && d.repositories.repositories.find((x) => x.name === n); return r ? r.state : null; };
  const unconfirmed = open.filter((l) => ["unreadable", "not_checked"].includes(state(l.repository)));
  return { confirmed: open.filter((l) => !unconfirmed.includes(l)), unconfirmed };
}
// Honest headline of the whole app. The engine counted; this only chooses words.
export function headline(d) {
  const st = d.status, reps = d.repositories;
  if (!st || !["yes", "no"].includes(st.leaking_now.state)) return { tone: "unknown", reason: st ? st.leaking_now.unknown_reason || "no_record" : "engine_unavailable" };
  const unread = reps ? (reps.totals.by_state.find((x) => x.state === "unreadable") || { count: 0 }).count : 0;
  const unchecked = reps ? (reps.totals.by_state.find((x) => x.state === "not_checked") || { count: 0 }).count : 0;
  if (st.leaking_now.state === "yes") {
    const sp = openSplit(d);
    return { tone: "leak", open: reps ? sp.confirmed.length : st.totals.open_now, unconfirmed: reps ? sp.unconfirmed.length : 0, unread, unchecked };
  }
  if (reps && reps.totals.repositories === 0) return { tone: "empty" };
  if (unread || unchecked) return { tone: "partial", unread, unchecked };
  return { tone: "clear" };
}
// "2 leaks open", "1 leak open, 1 not confirmed", "1 leak not confirmed".
export function openWords(h, { verb = false } = {}) {
  const n = (c) => `${c} ${c === 1 ? "leak" : "leaks"}`;
  const is = verb ? (h.open === 1 ? " is" : " are") : "";
  if (h.open == null) return "Leaks are open";
  if (!h.open && h.unconfirmed) return `${n(h.unconfirmed)} not confirmed`;
  return `${n(h.open)}${is} open${h.unconfirmed ? `, ${h.unconfirmed} not confirmed` : ""}`;
}
// A check runs when the samples say so, or after "Check all now" until "Stop".
export function isRunning(d, ui = {}) {
  if (ui.stopped) return false;
  if (ui.checking) return true;
  return !!(d.report && d.report.state === "running");
}
// The report of the check that runs: the running sample is the report of a check just started.
export function liveReport(d, ui) {
  if (!isRunning(d, ui)) return null;
  return d.report && d.report.state === "running" ? d.report : d.live;
}
export function openLeaksOf(d, repo) {
  return (d.status ? d.status.open_leaks : []).filter((l) => l.repository === repo);
}
// The repository a page opens on: the first one that needs a look, else the first.
export function firstToLook(reps) {
  return reps.find((r) => r.state === "leak_open") || reps.find((r) => r.state === "unreadable") || reps[0];
}

// Day slots from the first to the last day a page covers (spacing and labels only).
export function dayList(isos) {
  const ms = isos.map((i) => new Date(timeKey(i)).getTime());
  const out = [];
  for (let t = Math.min(...ms); t <= Math.max(...ms); t += DAY) out.push(new Date(t + DAY / 2).toISOString());
  return out;
}
export const dayId = (iso) => timeKey(iso);
export const HOWTO = {
  remove_from_tree: "Delete it from your files and commit the change. Then check again.",
  rewrite_history: "Remove it from older commits too: a new commit alone leaves it in the history. Then check again.",
  rotate_secret: "Make the old secret invalid and issue a new one: removing it from the code is not enough. Then check again.",
  rerun_check: "Run the check again.",
  grant_read_access: "Give Spillproof read access to this repository. Then check again.",
};
