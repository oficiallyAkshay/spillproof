// The local activity record: one JSON line for each check, in <home>/activity.jsonl (mode 600, 90 days). It holds counts and keyed ids,
// never found text, a word or a file name. The write runs in a background process, and any fault in it is swallowed: a record that
// cannot be written never stops or slows a push. The format is in docs/reference.md.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cleanParts } from './timing.mjs';

const RETAIN_DAYS = 90;
const WRITER = fileURLToPath(new URL('./activity-write.mjs', import.meta.url));
const MAX_PAYLOAD = 100000; // an environment string holds at most 128 KB

export const homeOf = (env = process.env) => env.SPILLPROOF_HOME || (env.HOME ? path.join(env.HOME, '.spillproof') : null);

// The name of the coding agent that runs the command, or null. SPILLPROOF_AGENT names one by hand.
export function detectAgent(env = process.env) {
  const own = String(env.SPILLPROOF_AGENT || '').toLowerCase();
  if (/^[a-z0-9._-]{1,32}$/.test(own)) return own;
  if (env.CLAUDECODE) return 'claude-code';
  if (env.CODEX_SANDBOX || env.CODEX_CI || env.CODEX_THREAD_ID) return 'codex';
  if (env.CURSOR_AGENT) return 'cursor';
  if (env.GEMINI_CLI) return 'gemini-cli';
  if (env.OPENCODE) return 'opencode';
  return null;
}

// The place of a find, as a check names it: its file label without the commit, so a rewritten commit keeps the place.
export function placeOf(file) {
  const f = String(file ?? '');
  let m = /^history:[0-9a-f]{8}:(.*)$/s.exec(f); if (m) return m[1];
  if (/^commit:[0-9a-f]{8}$/.test(f)) return 'commit-message';
  if (/^tag:[0-9a-f]{8}$/.test(f)) return 'tag';
  m = /^staged:(.*)$/s.exec(f); if (m) return m[1];
  return f;
}

const keyed = (key, ...parts) => crypto.createHmac('sha256', key).update(parts.join('\0')).digest('hex').slice(0, 32);

function readKey(home) {
  const f = path.join(home, 'activity.key');
  const read = () => fs.readFileSync(f, 'utf8').trim();
  try { const k = read(); if (k) return k; } catch { /* made below */ }
  fs.mkdirSync(home, { recursive: true, mode: 0o700 });
  try { fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' }); } catch { /* another writer made it */ }
  return read();
}

const repositoryOf = (dir, url) => {
  let u = url || '';
  if (!u && dir) { const r = spawnSync('git', ['-C', dir, 'remote', 'get-url', 'origin'], { encoding: 'utf8' }); if (r.status === 0) u = r.stdout.trim(); }
  const m = /[:/]([^/:]+\/[^/:]+?)(?:\.git)?\/?$/.exec(u);
  return m ? m[1].toLowerCase() : path.basename(path.resolve(dir || '.')).toLowerCase();
};

const readLog = (file, cutoff) => {
  let text = ''; try { text = fs.readFileSync(file, 'utf8'); } catch { return { entries: [], pruned: false }; }
  const all = text.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } });
  const entries = all.filter((e) => e && typeof e.at === 'string' && Date.parse(e.at) >= cutoff);
  return { entries, pruned: entries.length !== all.length };
};

// The finds still open in a record: a find is open from the line that shows it, until a line marks it `fixed`. The writer below and the
// engine's answers (src/engine.mjs) both read the record through this one rule. -> Map of `<repository>\0<id>` to { repository, id, rule, since }.
export function openFinds(entries, repository = null) {
  const open = new Map();
  for (const e of entries) {
    if (repository !== null && e.repository !== repository) continue;
    for (const f of e.finds || []) {
      const k = `${e.repository}\0${f.id}`;
      if (f.state === 'fixed') open.delete(k); else open.set(k, { repository: e.repository, id: f.id, rule: f.rule, since: open.get(k)?.since ?? e.at });
    }
  }
  return open;
}

// Writes one line for a payload. Finds still there are `new` (first time) or `open`; a find that an earlier check of the same repository
// had, and that a later check read again and no longer sees, is `fixed`: by the agent when that check ran in one, by a person when it ran
// in no agent, null for an audit. A place the later check did not read leaves its find open: never a guess.
export function writeActivity(p, now = Date.now()) {
  const home = p.home; if (!home) return;
  fs.mkdirSync(home, { recursive: true, mode: 0o700 });
  const unlock = lock(path.join(home, 'activity.lock'));
  try { writeLocked(p, now, home, Boolean(unlock)); } finally { if (unlock) unlock(); }
}

// One writer at a time for the read, the compare and the write: a plain append never loses a line, and the prune (a rewrite) runs only
// under this lock, so no appender can slip a line between its read and its rename. A lock held longer than STALE_MS is a dead writer's.
const LOCK_WAIT_MS = 5000; const STALE_MS = 10000;
function lock(dir) {
  const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  const until = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try { fs.mkdirSync(dir, { mode: 0o700 }); return () => { try { fs.rmdirSync(dir); } catch { /* gone */ } }; } catch (e) {
      if (e.code !== 'EEXIST') return null;
      try { if (Date.now() - fs.statSync(dir).mtimeMs > STALE_MS) { fs.rmdirSync(dir); continue; } } catch { continue; }
      if (Date.now() > until) return null;
      sleep(5);
    }
  }
}

function writeLocked(p, now, home, locked) {
  const key = readKey(home);
  const repository = repositoryOf(p.dir, p.url);
  const file = path.join(home, 'activity.jsonl');
  const { entries, pruned } = readLog(file, now - RETAIN_DAYS * 86400000);
  const open = new Map([...openFinds(entries, repository)].map(([, f]) => [f.id, f.rule]));
  const id = (rule, place) => keyed(key, repository, rule, place);
  const now_ = new Map();
  for (const f of p.finds || []) now_.set(id(f.rule, placeOf(f.place)), f.rule);
  let places = p.places || [];
  if (p.readAll && p.dir) { const r = spawnSync('git', ['-C', p.dir, 'ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status === 0) places = places.concat(r.stdout.split('\0').filter(Boolean)); }
  const read = new Set();
  for (const rule of new Set(open.values())) for (const pl of places) read.add(id(rule, placeOf(pl)));
  const fixedBy = p.step === 'audit' ? null : p.agent ? 'agent' : 'person';
  const finds = [...now_].map(([i, rule]) => ({ id: i, rule, state: open.has(i) ? 'open' : 'new', fixedBy: null }));
  for (const [i, rule] of open) if (!now_.has(i) && read.has(i)) finds.push({ id: i, rule, state: 'fixed', fixedBy });
  const line = JSON.stringify({ v: 1, at: new Date(now).toISOString(), machine: os.hostname(), repository, public: p.public ?? null, step: p.step, agent: p.agent ?? null, result: p.result, ms: Math.round(p.ms) || 0, ...(cleanParts(p.parts) ? { parts: cleanParts(p.parts) } : {}), finds });
  if (pruned && locked) {
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, `${[...entries.map((e) => JSON.stringify(e)), line].join('\n')}\n`, { mode: 0o600 });
    fs.renameSync(tmp, file);
  } else {
    const fd = fs.openSync(file, 'a', 0o600);
    try { fs.fchmodSync(fd, 0o600); fs.writeSync(fd, `${line}\n`); } finally { fs.closeSync(fd); }
  }
}

// recordActivity({ dir, url, step, result, ms, finds: [{rule, place}], places, readAll, public }, { env })
// Starts the writer and returns at once; the writer is not waited for. SPILLPROOF_NO_ACTIVITY=1 turns the record off, and
// SPILLPROOF_ACTIVITY_SYNC=1 writes in this process (for tests). Never throws.
export function recordActivity(args, { env = process.env } = {}) {
  try {
    if (env.SPILLPROOF_NO_ACTIVITY) return;
    const home = homeOf(env); if (!home) return;
    let payload = { ...args, home, agent: detectAgent(env), dir: args.dir ? path.resolve(args.dir) : '' };
    if (JSON.stringify(payload).length > MAX_PAYLOAD) payload = { ...payload, places: [] };
    if (env.SPILLPROOF_ACTIVITY_SYNC) { writeActivity(payload); return; }
    const child = spawn(process.execPath, [WRITER], { detached: true, stdio: 'ignore', env: { ...process.env, SPILLPROOF_ACTIVITY_PAYLOAD: JSON.stringify(payload) } });
    child.on('error', () => {}); child.unref();
  } catch { /* a record that cannot be written never stops a push */ }
}
