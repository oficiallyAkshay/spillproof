// The optional reading step: new prose and test data go to a reader the settings name (`readCommand`, a list: program and
// arguments) that answers pass or hold with one reason. Spillproof names no provider and sends the text nowhere else.
//   * Only new text is read: prose, comments, commit messages, fixtures and test data. Code, lock files and generated files are not.
//   * Text a rule refuses never reaches the reader (the caller passes the text rules; a flagged line is left out).
//   * Each answer is kept by content in a private folder, so the same text is never read twice. A push whose text was read
//     already asks nothing. A push without an answer waits at most READ_WAIT_MS, then it is held.
//   * The reason and the text stay in the private folder; output carries the id of the held text and its kind only.
//     `spillproof --show-read <id>` prints them on the owner's machine, `--approve-read <id>` lets exactly that text pass.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { baseDir } from './env.mjs';

export const READ_WAIT_MS = 60000;
export const MAX_ITEM = 8000;
const MIN_TEXT = 12;
const LOCK_STALE_MS = READ_WAIT_MS + 10000;

const LOCK = /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|Cargo\.lock|Gemfile\.lock|poetry\.lock|uv\.lock|composer\.lock|go\.sum)$|\.lock$/i;
const GENERATED = /(^|\/)(dist|build|out|coverage|node_modules|vendor|generated|\.next)\/|\.min\.(js|css)$|\.map$|\.(png|jpe?g|gif|webp|ico|pdf|woff2?|ttf|otf|zip|gz|tgz)$/i;
const PROSE = /\.(md|markdown|txt|rst|adoc)$/i;
const CODE = /\.(mjs|cjs|js|jsx|ts|tsx|py|rb|go|rs|java|kt|swift|c|h|cc|cpp|cs|php|sh|bash|zsh|sql|css|scss|html|vue|svelte)$/i;
const DATA = /\.(json|jsonl|ndjson|csv|tsv|ya?ml|eml|xml|txt|md)$/i;
const TESTDIR = /(^|\/)(tests?|__tests__|spec|fixtures?|__fixtures__|testdata|test-data|samples?)\//i;
const COMMENT = /^\s*(\/\/|\/\*|\*|#(?!!)|--\s|<!--)/;

// What a file is for the reader: 'prose', 'test-data', 'comment' (only its comment lines are read) or null (not read).
export function kindOf(file) {
  if (LOCK.test(file) || GENERATED.test(file)) return null;
  if (PROSE.test(file)) return 'prose';
  if (TESTDIR.test(file) && DATA.test(file)) return 'test-data';
  if (CODE.test(file)) return 'comment';
  return null;
}

// Cut text into pieces of at most MAX_ITEM characters, on line ends.
function pieces(lines) {
  const out = []; let cur = []; let n = 0;
  for (const l of lines) {
    if (n + l.length + 1 > MAX_ITEM && cur.length) { out.push(cur); cur = []; n = 0; }
    cur.push(l.slice(0, MAX_ITEM)); n += Math.min(l.length, MAX_ITEM) + 1;
  }
  if (cur.length) out.push(cur);
  return out;
}
const push = (items, kind, lines) => {
  for (const p of pieces(lines)) { const text = p.join('\n'); if (text.trim().length >= MIN_TEXT) items.push({ kind, text }); }
};

// The items of one commit: its message, and the added lines of each file that is prose, a comment or test data.
// `added` is a list of { file, lines: [text] } (added lines only); `clean(text)` is false for a line a rule refuses.
export function commitItems({ message, added, clean = () => true }) {
  const items = [];
  push(items, 'commit-message', String(message || '').split('\n').filter(clean));
  for (const { file, lines } of added) {
    const kind = kindOf(file);
    if (!kind) continue;
    push(items, kind, lines.filter((l) => clean(l) && (kind !== 'comment' || COMMENT.test(l))));
  }
  return items;
}

const readHome = (env) => { const h = baseDir(env) || (env.HOME ? path.join(env.HOME, '.spillproof') : null); return h && path.join(h, 'reads'); };
export const itemKey = (command, item) => crypto.createHash('sha256').update(JSON.stringify([command, item.text])).digest('hex');
const recFile = (dir, key) => path.join(dir, `${key}.json`);
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function readRec(dir, key) { try { return JSON.parse(fs.readFileSync(recFile(dir, key), 'utf8')); } catch { return null; } }
function writeRec(dir, key, rec) {
  const f = recFile(dir, key); const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(rec), { mode: 0o600 }); fs.renameSync(tmp, f);
}
// The answer in force for a record: pass, hold, or null (not read: absent, or an earlier try that got no answer).
const answer = (rec) => (!rec ? null : rec.approved ? { verdict: 'pass' } : rec.retry ? null : { verdict: rec.verdict });

// The reader's reply: a JSON line { verdict: 'pass'|'hold', reason }, or a line that starts with pass or hold. Anything else is no answer.
export function parseReply(out) {
  const line = String(out || '').split('\n').map((l) => l.trim()).filter(Boolean).at(-1) || '';
  try { const j = JSON.parse(line); if (j && (j.verdict === 'pass' || j.verdict === 'hold')) return { verdict: j.verdict, reason: String(j.reason || '').slice(0, 300) }; } catch { /* plain form below */ }
  const m = /^(pass|hold)\b[:\s-]*(.*)$/i.exec(line);
  return m ? { verdict: m[1].toLowerCase(), reason: m[2].slice(0, 300) } : null;
}

export function runReader(command, item, ms, env = process.env) {
  if (ms < 1000) return null;
  const r = spawnSync(command[0], command.slice(1), { input: JSON.stringify({ kind: item.kind, text: item.text }), encoding: 'utf8', timeout: ms, maxBuffer: 1 << 20, env });
  return r.error || r.status !== 0 ? null : parseReply(r.stdout);
}

// Read the items that have no answer. Returns { held: [{ id, kind }], read: n, faults: [line] }.
// A held item is a hold the owner has not approved, or an item with no answer by the deadline.
export function readItems(items, { command, env = process.env, deadline = Date.now() + READ_WAIT_MS } = {}) {
  const out = { held: [], read: 0, faults: [] };
  const dir = readHome(env);
  if (!dir) { out.faults.push('no private folder for the reader answers: set SPILLPROOF_HOME'); return out; }
  try { fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); } catch { out.faults.push('the folder for the reader answers cannot be made'); return out; }
  const seen = new Set();
  for (const item of items) {
    const key = itemKey(command, item);
    if (seen.has(key)) continue; seen.add(key);
    const held = () => out.held.push({ id: key.slice(0, 12), kind: item.kind });
    let a = answer(readRec(dir, key));
    if (!a) {
      const lock = path.join(dir, `${key}.lock`);
      let mine = false;
      for (;;) {
        try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx', mode: 0o600 }); mine = true; break; } catch { /* another reader has it */ }
        try { if (Date.now() - fs.statSync(lock).mtimeMs > LOCK_STALE_MS) fs.rmSync(lock, { force: true }); } catch { /* gone */ }
        a = answer(readRec(dir, key));
        if (a || Date.now() >= deadline) break;
        sleep(200);
      }
      if (mine) {
        try {
          a = answer(readRec(dir, key));
          if (!a) {
            const reply = runReader(command, item, Math.min(READ_WAIT_MS, deadline - Date.now()), env);
            const prev = readRec(dir, key) || {};
            writeRec(dir, key, reply ? { verdict: reply.verdict, reason: reply.reason, kind: item.kind, text: item.text, approved: prev.approved } : { verdict: 'hold', reason: 'no answer from the reader', kind: item.kind, text: item.text, retry: true, approved: prev.approved });
            a = answer(readRec(dir, key));
            if (reply) out.read++;
          }
        } finally { fs.rmSync(lock, { force: true }); }
      }
    }
    if (!a || a.verdict !== 'pass') held();
  }
  return out;
}

// `--approve-read <id>` and `--show-read <id>`: an id is the first 12 characters of a key. { ok, rec? , message }.
function findRec(id, env) {
  const dir = readHome(env);
  if (!/^[0-9a-f]{12,64}$/.test(id || '') || !dir) return { message: 'no such held text: give the id the refused push printed' };
  let names = [];
  try { names = fs.readdirSync(dir).filter((n) => n.startsWith(id) && n.endsWith('.json')); } catch { /* none */ }
  if (names.length !== 1) return { message: 'no such held text: give the id the refused push printed' };
  const key = names[0].slice(0, -5);
  return { dir, key, rec: readRec(dir, key) };
}
export function approveRead(id, env = process.env) {
  const f = findRec(id, env);
  if (!f.rec) return { ok: false, message: f.message || 'that record cannot be read' };
  writeRec(f.dir, f.key, { ...f.rec, approved: true });
  return { ok: true, message: 'approved: exactly that text passes from now on' };
}
export function showRead(id, env = process.env) {
  const f = findRec(id, env);
  if (!f.rec) return { ok: false, message: f.message || 'that record cannot be read' };
  return { ok: true, message: `kind: ${f.rec.kind}\nreason: ${f.rec.reason}\n---\n${f.rec.text}` };
}

// The one question for a held push: { repository, kind, count } to the program `askCommand` names. Best effort; nothing else is sent.
export function askOwner(askCommand, { repository, held }) {
  if (!Array.isArray(askCommand) || !askCommand.length || !held.length) return;
  const kind = [...new Set(held.map((h) => h.kind))].sort().join(',');
  spawnSync(askCommand[0], askCommand.slice(1), { input: JSON.stringify({ repository, kind, count: held.length }), timeout: 20000, stdio: ['pipe', 'ignore', 'ignore'] });
}

// The name of the repository a push goes to, for the question: the last part of the remote address, else the folder name.
export function repoName(url, dir) {
  const m = /([^/:\\]+?)(?:\.git)?\/?$/.exec(String(url || ''));
  return m && /^[\w.-]+$/.test(m[1]) ? m[1] : path.basename(dir);
}
