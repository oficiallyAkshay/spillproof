// The engine's answers to the app, as the contract in contract/ names them: one JSON document for each part on standard output.
//   spillproof --engine status|repositories|runs|rules|report|actions [--from t] [--to t] [--page-size n] [--cursor c] [--action a --key k]
// It reads the local activity record only: no network call, nothing written. Which finds are new, open or fixed was decided when the
// record was written (src/activity.mjs); this file reads those states and never decides them again. A line it cannot read is skipped
// and counted in `skipped_lines`.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { homeOf, openFinds } from './activity.mjs';

const PARTS = ['status', 'repositories', 'runs', 'rules', 'report', 'actions'];
export const ERROR_CODES = ['engine_unavailable', 'bad_request', 'range_invalid', 'unknown_run', 'version_unsupported', 'internal_fault'];
const VERSION = { major: 1, minor: 0 };
const DAY = 86400000;
const ERRORS = {
  engine_unavailable: ['The check engine does not answer.', 'Try again in a minute.'],
  bad_request: ['The request is not one the contract allows.', 'Fix the request and send it again.'],
  range_invalid: ['The time range is not valid.', 'Send a range that ends after it starts.'],
  unknown_run: ['There is no check with that id.', 'Pick a check from the history.'],
  version_unsupported: ['The contract version is not supported.', 'Update the app or the engine.'],
  internal_fault: ['The engine failed while it answered.', 'Try again, and report it if it stays.'],
};
// What each check looks for, in plain words, as the rules page shows it.
const CHECKS = [
  ['old_history', 'Looks at older commits as well as the files you have now.'],
  ['private_word', 'Looks for the words on your private list.'],
  ['repo_name', 'Looks for names of your private repositories.'],
  ['key', 'Looks for keys and tokens.'],
  ['address', 'Looks for addresses of private machines.'],
  ['contact', 'Looks for personal contact details.'],
  ['file', 'Looks for files that should never be public.'],
];
const STEPS = new Set(['commit', 'push', 'audit']);
const RESULTS = new Set(['passed', 'refused', 'failed']);

// The kind of a find, from the rule that made it, and what to do next.
function kindOf(rule) {
  const r = String(rule);
  if (/^(private-word|owner-remark|ticket-id)/.test(r)) return 'private_word';
  if (/^private-repo-name/.test(r)) return 'repo_name';
  if (/^(identity|us-ssn|payment-card|linkedin|email|phone)/.test(r)) return 'contact';
  if (/(address|ipv6|tunnel-link|private-link)/.test(r)) return 'address';
  if (/^(dotenv|agent-local-file|agent-session-path|file)/.test(r)) return 'file';
  if (/^history-/.test(r)) return 'old_history';
  return 'key';
}
const STEP_OF = { key: 'rotate_secret', old_history: 'rewrite_history' };
const nextStep = (kind) => STEP_OF[kind] || 'remove_from_tree';

const iso = (ms) => new Date(ms).toISOString();
const byKind = (kinds) => { const m = new Map(); for (const k of kinds) m.set(k, (m.get(k) || 0) + 1); return [...m].map(([kind, count]) => ({ kind, count })); };
const finds = (kinds) => ({ total: kinds.length, by_kind: byKind(kinds), unknown_reason: null });
const repoName = (full) => {
  const n = String(full).split('/').pop().replace(/[^A-Za-z0-9_.-]/g, '-').slice(0, 100);
  return /^[A-Za-z0-9]/.test(n) ? n : `r${n}`.slice(0, 100);
};

class Refusal extends Error { constructor(code) { super(code); this.code = code; } }

const readable = (f) => f && typeof f.id === 'string' && typeof f.rule === 'string' && (f.state === 'new' || f.state === 'open' || f.state === 'fixed');

// Reads the record: the lines it can read, in the order written, and how many it skipped.
export function readRecord(home) {
  let text = null;
  try { if (home) text = fs.readFileSync(path.join(home, 'activity.jsonl'), 'utf8'); } catch { /* no record */ }
  if (text === null) return { exists: false, entries: [], skipped: 0 };
  const entries = [];
  let skipped = 0;
  for (const line of text.split('\n')) {
    if (!line) continue;
    let e = null;
    try { e = JSON.parse(line); } catch { /* skipped below */ }
    const t = e && Date.parse(e.at);
    if (!(e && e.v === 1 && typeof e.repository === 'string' && e.repository && t === t && STEPS.has(e.step) && RESULTS.has(e.result) && Array.isArray(e.finds) && e.finds.every(readable))) { skipped += 1; continue; }
    e.t = t; e.line = entries.length; entries.push(e);
  }
  return { exists: true, entries, skipped };
}

const time = (v) => { const t = Date.parse(v); if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(String(v)) || !Number.isFinite(t)) throw new Refusal('bad_request'); return t; };
const pageSize = (v) => { if (v === undefined) return 20; if (!/^\d{1,3}$/.test(v) || +v < 1 || +v > 100) throw new Refusal('bad_request'); return +v; };

function status(rec, o, now) {
  const to = o.to === undefined ? now : time(o.to);
  const from = o.from === undefined ? to - 7 * DAY : time(o.from);
  if (from > to) throw new Refusal('range_invalid');
  const base = { contract_version: VERSION, generated_at: iso(now), skipped_lines: rec.skipped, range: { from: iso(from), to: iso(to) } };
  if (!rec.entries.length) return { ...base, totals: { runs: null, repositories_checked: null, leaks_found: null, open_now: null, fixed: null, by_kind: [], unknown_reason: 'no_record' }, leaking_now: { state: 'unknown', unknown_reason: 'no_record' }, open_leaks: [] };
  const inRange = rec.entries.filter((e) => e.t >= from && e.t <= to);
  const found = inRange.flatMap((e) => e.finds.filter((f) => f.state === 'new').map((f) => kindOf(f.rule)));
  const open = [...openFinds(rec.entries).values()].map((f) => ({ repository: repoName(f.repository), kind: kindOf(f.rule), age_ms: Math.max(0, now - Date.parse(f.since)) }))
    .sort((a, b) => b.age_ms - a.age_ms).map((f) => ({ ...f, next_step: nextStep(f.kind) }));
  return {
    ...base,
    totals: { runs: inRange.length, repositories_checked: new Set(inRange.map((e) => repoName(e.repository))).size, leaks_found: found.length, open_now: open.length, fixed: inRange.reduce((s, e) => s + e.finds.filter((f) => f.state === 'fixed').length, 0), by_kind: byKind(found), unknown_reason: null },
    leaking_now: { state: open.length ? 'yes' : 'no', unknown_reason: null },
    open_leaks: open,
  };
}

function repositories(rec, now) {
  const last = new Map();
  for (const e of rec.entries) last.set(repoName(e.repository), e);
  const open = [...openFinds(rec.entries).values()];
  const list = [...last].map(([name, e]) => {
    const kinds = open.filter((f) => repoName(f.repository) === name).map((f) => kindOf(f.rule));
    const state = e.result === 'failed' ? 'unreadable' : kinds.length ? 'leak_open' : 'clear';
    return {
      name, state,
      last_check: state === 'unreadable' ? { value: null, unknown_reason: 'unreadable' } : { value: iso(e.t), unknown_reason: null },
      finds: state === 'unreadable' ? { total: null, by_kind: [], unknown_reason: 'unreadable' } : finds(kinds),
    };
  }).sort((a, b) => (a.name < b.name ? -1 : 1));
  const by_state = [...new Set(list.map((r) => r.state))].map((state) => ({ state, count: list.filter((r) => r.state === state).length }));
  return { contract_version: VERSION, generated_at: iso(now), skipped_lines: rec.skipped, totals: { repositories: list.length, by_state }, repositories: list };
}

const runOf = (e) => {
  const kinds = e.finds.filter((f) => f.state !== 'fixed').map((f) => kindOf(f.rule));
  const failed = e.result === 'failed';
  return {
    id: `run-${crypto.createHash('sha256').update(`${e.at}\0${e.repository}\0${e.line}`).digest('hex').slice(0, 8)}`,
    started_at: iso(e.t),
    duration_ms: { value: Math.round(Number(e.ms)) >= 0 ? Math.round(Number(e.ms)) : 0, unknown_reason: null },
    scope: e.step === 'audit' ? 'one_repository' : 'push_screen',
    outcome: failed ? 'failed' : kinds.length ? 'leaks_found' : 'clear',
    repositories_checked: failed ? { value: null, unknown_reason: 'engine_unavailable' } : { value: 1, unknown_reason: null },
    finds: failed ? { total: null, by_kind: [], unknown_reason: 'engine_unavailable' } : finds(kinds),
  };
};

function runs(rec, o, now) {
  const size = pageSize(o['page-size']);
  if (o.cursor !== undefined && !/^c[0-9a-f]{8}$/.test(o.cursor)) throw new Refusal('bad_request');
  const start = o.cursor === undefined ? 0 : parseInt(o.cursor.slice(1), 16);
  const all = [...rec.entries].reverse();
  if (start > all.length) throw new Refusal('bad_request');
  const end = start + size;
  return {
    contract_version: VERSION, generated_at: iso(now), skipped_lines: rec.skipped,
    page: { size, total: all.length, next_cursor: end < all.length ? `c${end.toString(16).padStart(8, '0')}` : null },
    runs: all.slice(start, end).map(runOf),
  };
}

// The private list is in use when the command that gives it is set in the environment; a settings file is not read here, so without
// the variable the answer is unknown.
const rules = (env, now) => ({
  contract_version: VERSION, generated_at: iso(now), checks: CHECKS.map(([id, text]) => ({ id, text })),
  private_list: env.SPILLPROOF_PRIVATE_LIST_COMMAND ? { state: 'in_use', unknown_reason: null } : { state: 'unknown', unknown_reason: 'not_checked' },
});

// No full check is run from this command yet, so the report is the contract's "no report yet".
const report = (now) => ({
  contract_version: VERSION, generated_at: iso(now), run_id: 'run-00000000', scope: 'all_public', state: 'running', started_at: iso(now),
  finished_at: { value: null, unknown_reason: 'check_running' }, repositories_total: 0, repositories_checked: 0, repositories_unreadable: 0,
  totals: { total: null, by_kind: [], unknown_reason: 'no_record' }, results: [],
});

// A full check cannot be started here, so there is never one to stop or join; the same key always gets the same answer.
function actions(o, now) {
  if (!['start', 'stop', 'join'].includes(o.action) || !/^[0-9a-f]{16}$/.test(String(o.key))) throw new Refusal('bad_request');
  if (o.action === 'start') throw new Refusal('engine_unavailable');
  return { contract_version: VERSION, generated_at: iso(now), action: o.action, key: o.key, result: o.action === 'stop' ? 'already_stopped' : 'nothing_to_join', run_id: null };
}

export const errorOf = (code, now) => ({ contract_version: VERSION, generated_at: iso(now), error: { code, sentence: ERRORS[code][0], next_step: ERRORS[code][1] } });

// -> { code, out, err }: the exit code, the JSON for standard output (one line) and the words for people for standard error.
export function runEngine(o, { env = process.env, now = Date.now() } = {}) {
  try {
    if (!PARTS.includes(o.part)) throw new Refusal('bad_request');
    const home = homeOf(env);
    const answer = o.part === 'rules' ? rules(env, now) : o.part === 'report' ? report(now) : o.part === 'actions' ? actions(o, now) : null;
    if (answer) return { code: 0, out: JSON.stringify(answer), err: '' };
    const rec = readRecord(home);
    const a = o.part === 'status' ? status(rec, o, now) : o.part === 'runs' ? runs(rec, o, now) : repositories(rec, now);
    return { code: 0, out: JSON.stringify(a), err: rec.skipped ? `${rec.skipped} unreadable line(s) of the record were skipped.\n` : '' };
  } catch (e) {
    const code = e instanceof Refusal ? e.code : 'internal_fault';
    return { code: 1, out: JSON.stringify(errorOf(code, Number.isFinite(now) ? now : Date.now())), err: `${ERRORS[code][0]} ${ERRORS[code][1]}\n` };
  }
}
