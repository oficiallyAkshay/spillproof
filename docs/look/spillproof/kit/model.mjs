/* View models. Every number shown comes from a contract field and is carried as a Fact:
   { value, path, reason }. Nothing here adds, counts or averages contract numbers.
   Unknown is value null with a reason, never 0 and never clean. */

export const STATES = {
  home: ["full", "thin", "empty", "all-clear", "leak-open", "no-record", "unread-repo", "check-running", "light", "dark"],
  repositories: ["full", "thin", "empty", "all-clear", "leak-open", "no-record", "unread-repo", "check-running", "light", "dark"],
  rules: ["full", "thin", "no-list", "light", "dark"],
  "menu-bar": ["leak-open", "all-clear", "no-record", "unread-repo", "check-running", "light", "dark"],
  "check-all": ["before-first", "running", "already-running", "done", "failed", "unread-repo", "light", "dark"],
};

/* which contract sample files answer a state of a screen */
export function sources(screen, state) {
  const first = state === "before-first";
  const s0 = state === "before-first" ? "idle" : state === "unread-repo" ? (screen === "check-all" ? "unread-repo" : "unreadable-repo") : state;
  const s = s0 || (screen === "rules" ? "full" : screen === "check-all" ? "idle" : screen === "menu-bar" ? "leak-open" : "full");
  const appearance = s === "light" || s === "dark" ? s : null;
  const running = s === "check-running" || s === "running" || s === "already-running";
  const base = appearance ? (screen === "menu-bar" ? "leak-open" : screen === "check-all" ? "done" : "full") : s === "check-running" ? "full" : s;
  if (screen === "rules") return { rules: ["rules", base === "no-list" ? "no-list" : base === "thin" ? "thin" : "full"], appearance, running: false };
  if (screen === "check-all") {
    const map = { idle: ["report", first ? "empty" : "full"], "unread-repo": ["report", "unreadable-repo"], running: ["report", "no-record"], "already-running": ["report", "no-record"], done: ["report", "full"], failed: ["report", "failed"] };
    const extra = s === "running" ? ["actions", "start-response"] : s === "already-running" ? ["actions", "start-again-response"] : null;
    return { report: map[base] || ["report", "full"], action: extra, status: ["status", "full"], appearance, running, state: s, first };
  }
  const pick = base === "no-record" ? { status: "no-record", runs: "empty", repositories: "no-record" }
    : base === "unreadable-repo" ? { status: "all-clear", runs: "all-clear", repositories: "unreadable-repo" }
    : { status: base, runs: base, repositories: base };
  const out = { status: ["status", pick.status], appearance, running };
  if (screen === "home" || screen === "repositories") { out.runs = ["runs", pick.runs]; out.repositories = ["repositories", pick.repositories]; }
  if (screen === "menu-bar") { out.report = running ? ["report", "no-record"] : null; if (base === "unreadable-repo") out.repositories = ["repositories", "unreadable-repo"]; }
  if (screen === "home" && running) out.report = ["report", "no-record"];
  return out;
}

const at = (o, path) => path.replace(/\[(\d+)\]/g, ".$1").split(".").reduce((a, k) => (a == null ? a : a[k]), o);
/* a fact read from a scalar field; the sibling unknown_reason lives next to it or on the parent */
export function fact(name, answer, path, reasonPath) {
  const value = at(answer, path);
  const reason = reasonPath ? at(answer, reasonPath) : null;
  return { value: value === undefined ? null : value, path: name + "." + path, reason: value == null ? reason || "no_record" : null };
}
/* a fact read from a {value, unknown_reason} field */
export function vfact(name, obj, path) {
  const o = at(obj, path);
  return { value: o.value, path: name + "." + path + ".value", reason: o.value == null ? o.unknown_reason : null };
}
export const kinds = (name, list, path) => list.map((k, i) => ({ kind: k.kind, count: { value: k.count, path: name + "." + path + "[" + i + "].count", reason: null } }));

export function verdict(status, running) {
  const l = status.leaking_now;
  if (running) return { tone: "running", words: "Checking now" };
  if (l.state === "yes") return { tone: "leak", words: "leaks", count: fact("status", status, "totals.open_now", "totals.unknown_reason") };
  if (l.state === "unknown") return { tone: "unknown", words: "Not known", reason: l.unknown_reason };
  if (status.totals.runs === 0) return { tone: "unknown", words: "Nothing checked yet" };
  return { tone: "clear", words: "Nothing leaks" };
}

export function homeModel(a, flags = {}) {
  const st = a.status, rp = a.repositories, rn = a.runs;
  const figs = [
    ["Checks", "totals.runs"], ["Repositories checked", "totals.repositories_checked"],
    ["Leaks found", "totals.leaks_found"], ["Open now", "totals.open_now"],
  ].map(([label, p]) => ({ label, fact: fact("status", st, p, "totals.unknown_reason") }));
  const unreadable = rp ? rp.totals.by_state.findIndex((x) => x.state === "unreadable") : -1;
  return {
    verdict: verdict(st, flags.running),
    figures: figs,
    range: { from: st.range.from, to: st.range.to },
    byKind: kinds("status", st.totals.by_kind, "totals.by_kind"),
    leaks: st.open_leaks.map((l, i) => ({ repository: l.repository, kind: l.kind, age: { value: l.age_ms, path: "status.open_leaks[" + i + "].age_ms", reason: null }, step: l.next_step })),
    runs: rn ? rn.runs.map((r, i) => ({
      id: r.id, started: r.started_at, outcome: r.outcome, scope: r.scope,
      checked: vfact("runs", rn, "runs[" + i + "].repositories_checked"),
      finds: { value: r.finds.total, path: "runs.runs[" + i + "].finds.total", reason: r.finds.total == null ? r.finds.unknown_reason : null },
      duration: vfact("runs", rn, "runs[" + i + "].duration_ms"),
    })) : [],
    runsTotal: rn ? fact("runs", rn, "page.total") : null,
    repoTotal: rp ? fact("repositories", rp, "totals.repositories") : null,
    unreadable: unreadable < 0 ? null : { count: { value: rp.totals.by_state[unreadable].count, path: "repositories.totals.by_state[" + unreadable + "].count", reason: null } },
  };
}

export function reposModel(a, flags = {}) {
  const rp = a.repositories, st = a.status;
  const stateCount = rp.totals.by_state.map((x, i) => ({ state: x.state, count: { value: x.count, path: "repositories.totals.by_state[" + i + "].count", reason: null } }));
  const stepFor = (name) => (st.open_leaks.find((l) => l.repository === name) || {}).next_step;
  return {
    total: fact("repositories", rp, "totals.repositories"),
    byState: stateCount,
    running: !!flags.running,
    items: rp.repositories.map((r, i) => ({
      name: r.name, state: r.state,
      last: vfact("repositories", rp, "repositories[" + i + "].last_check"),
      lastReason: r.last_check.unknown_reason,
      finds: { value: r.finds.total, path: "repositories.repositories[" + i + "].finds.total", reason: r.finds.total == null ? r.finds.unknown_reason : null },
      kinds: kinds("repositories", r.finds.by_kind, "repositories[" + i + "].finds.by_kind"),
      step: r.state === "leak_open" ? stepFor(r.name) || "rerun_check" : r.state === "unreadable" ? "grant_read_access" : r.state === "not_checked" ? "rerun_check" : null,
    })),
  };
}

export function rulesModel(a) {
  const r = a.rules;
  return { checks: r.checks.map((c) => ({ id: c.id, text: c.text })), list: r.private_list };
}

export function checkModel(a, flags = {}) {
  const r = a.report;
  const done = r.state === "finished" || r.state === "failed";
  return {
    state: r.state, runId: r.run_id, scope: r.scope, started: r.started_at,
    finished: vfact("report", r, "finished_at"),
    total: fact("report", r, "repositories_total"),
    checked: fact("report", r, "repositories_checked"),
    unreadable: fact("report", r, "repositories_unreadable"),
    finds: { value: r.totals.total, path: "report.totals.total", reason: r.totals.total == null ? r.totals.unknown_reason : null },
    results: r.results.map((x, i) => ({
      repository: x.repository, state: x.state,
      finds: { value: x.finds.total, path: "report.results[" + i + "].finds.total", reason: x.finds.total == null ? x.finds.unknown_reason : null },
    })),
    action: a.action ? { action: a.action.action, result: a.action.result, runId: a.action.run_id } : null,
    done, running: r.state === "running", flags,
  };
}

/* every Fact a screen can show, for the test */
export function allFacts(obj, out = []) {
  if (obj && typeof obj === "object") {
    if ("path" in obj && "value" in obj && "reason" in obj) out.push(obj);
    else for (const v of Object.values(obj)) allFacts(v, out);
  }
  return out;
}
