// History read once. A big file that changes many times, or sits in two places, is not read again for each change:
// each distinct pair of versions is diffed once (`git diff-pairs`), and each distinct added line is kept once. What is kept goes
// to a folder of small files that gitleaks reads without git, and to a callback for the other rules.
// Each file in that folder carries the first place it was seen, as history:<commit>:<path>.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { OID } from './oid.mjs';
import { cleanEnv } from './env.mjs';

const ZERO = /^0+$/;
const CHUNK = 16 * 1024 * 1024;
const gitArgs = (dir, args) => ['-n', '19', 'git', '-C', dir, '-c', 'core.hooksPath=/dev/null', '-c', 'safe.directory=*', ...args];
const run = (dir, args, opts = {}) => spawnSync('nice', gitArgs(dir, args), { env: cleanEnv(), encoding: opts.encoding === undefined ? 'utf8' : opts.encoding, input: opts.input, maxBuffer: opts.maxBuffer || 1 << 30, stdio: opts.stdio });

// The raw change list of every commit: Map sha -> [[meta, path]] (every parent's changes, merges included).
function rawChanges(dir, shas) {
  const raw = new Map(shas.map((s) => [s, []]));
  if (!shas.length) return { raw };
  const r = run(dir, ['diff-tree', '--stdin', '-r', '-m', '-z', '--root', '--no-renames', '--no-color', '--no-ext-diff'], { input: `${shas.join('\n')}\n` });
  if (r.error || r.status !== 0) return { fault: 'the list of changed files could not be read' };
  const tok = r.stdout.split('\0'); let cur = null;
  for (let i = 0; i < tok.length; i++) {
    const t = tok[i];
    if (OID.test(t)) { cur = t; if (!raw.has(cur)) raw.set(cur, []); continue; }
    if (t.startsWith(':') && cur) { raw.get(cur).push([t, tok[i + 1] ?? '']); i++; }
  }
  return { raw };
}

// Reads the added lines of every distinct change once. `onAdded(label, line, text)` meets each distinct added line.
// Returns { dir, labels, raw, pairs, lines, fault? }; `dir` holds the lines to scan, `labels` maps its first folder name to a place.
export function readHistory(dir, shas, { onAdded = () => {}, progress = () => {} } = {}) {
  const rc = rawChanges(dir, shas);
  if (rc.fault) return { fault: rc.fault };
  const { raw } = rc;
  // The distinct changes: one entry for each pair of versions, named by the first place that holds it.
  const pairs = []; const seenPair = new Set();
  for (const [sha, entries] of raw) {
    for (const [meta, file] of entries) {
      const m = meta.split(' ');
      if (m[4]?.[0] === 'D' || m[1] === '160000' || m[1] === '120000' || m[0] === ':160000' || m[0] === ':120000' || ZERO.test(m[3] || '0')) continue;
      const key = `${m[2]}\0${m[3]}`;
      if (seenPair.has(key)) continue;
      seenPair.add(key);
      pairs.push({ meta, file, label: `history:${sha.slice(0, 8)}:${file}`, n: pairs.length });
    }
  }
  progress(`history: ${shas.length} commits, ${pairs.length} distinct changes`);
  const out = { dir: fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-hist-')), labels: new Map(), raw, pairs: pairs.length, lines: 0 };
  if (!pairs.length) return out;
  const patch = path.join(out.dir, '.patch');
  const fd = fs.openSync(patch, 'w', 0o600);
  const input = pairs.map((p) => `${p.meta.split(' ').slice(0, 5).join(' ')}\0${p.file}\0`).join('');
  const r = run(dir, ['diff-pairs', '-p', '-U0', '--no-color', '--no-ext-diff', '-z'], { input, stdio: ['pipe', fd, 'pipe'], encoding: 'utf8' });
  fs.closeSync(fd);
  if (r.error || r.status !== 0) {
    const why = String(r.stderr || '').split('\n').find(Boolean) || '';
    fs.rmSync(patch, { force: true });
    return { ...out, fault: /not a git command|usage: git diff-pairs|unknown option/i.test(why) ? 'the history could not be read: it needs git 2.49 or newer (git diff-pairs)' : 'the history changes could not be read' };
  }
  const seen = new Set();
  let b = -1; let hunk = false; let ln = 0; let cur = null; let buf = [];
  const flush = () => {
    if (cur && buf.length) {
      const sub = path.join(out.dir, String(cur.n));
      try { fs.mkdirSync(path.dirname(path.join(sub, cur.file)), { recursive: true }); fs.writeFileSync(path.join(sub, cur.file), `${buf.join('\n')}\n`, { mode: 0o600 }); }
      catch { fs.mkdirSync(sub, { recursive: true }); fs.writeFileSync(path.join(sub, `file${path.extname(cur.file).slice(0, 12)}`), `${buf.join('\n')}\n`, { mode: 0o600 }); }
      out.labels.set(String(cur.n), cur.label);
    }
    buf = [];
  };
  const eat = (line) => {
    if (line.startsWith('diff --git ')) {
      flush(); b++; cur = pairs[b] || null; hunk = false; return;
    }
    if (line.startsWith('@@')) { const m = /\+(\d+)/.exec(line); ln = m ? Number(m[1]) : 1; hunk = true; return; }
    if (!hunk || !cur) return;
    if (line[0] === '+') {
      const text = line.slice(1);
      const k = crypto.createHash('md5').update(text).digest('base64').slice(0, 16);
      if (!seen.has(k)) { seen.add(k); buf.push(text); out.lines++; onAdded(cur.label, ln, text); }
      ln++;
    }
  };
  const rd = fs.openSync(patch, 'r'); const chunk = Buffer.allocUnsafe(CHUNK); let carry = Buffer.alloc(0); let total = 0; let nextNote = 512 * 1024 * 1024;
  try {
    for (;;) {
      const n = fs.readSync(rd, chunk, 0, CHUNK, null);
      if (!n) break;
      total += n;
      if (total >= nextNote) { progress(`history: read ${Math.round(total / 1048576)} MB of changes, ${out.lines} distinct lines`); nextNote += 512 * 1024 * 1024; }
      const data = carry.length ? Buffer.concat([carry, chunk.subarray(0, n)]) : chunk.subarray(0, n);
      let start = 0; let i;
      while ((i = data.indexOf(10, start)) >= 0) { eat(data.toString('utf8', start, i)); start = i + 1; }
      carry = Buffer.from(data.subarray(start));
    }
    if (carry.length) eat(carry.toString('utf8'));
  } finally { fs.closeSync(rd); fs.rmSync(patch, { force: true }); }
  flush();
  if (b + 1 !== pairs.length) return { ...out, fault: 'the history changes did not match their list' };
  progress(`history: ${out.lines} distinct added lines from ${Math.round(total / 1048576)} MB of changes`);
  return out;
}

// The size of each blob: Map oid -> bytes (null for a missing one).
export function blobSizes(dir, oids) {
  const out = new Map(oids.map((o) => [o, null]));
  if (!oids.length) return out;
  const r = run(dir, ['cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)'], { input: `${oids.join('\n')}\n` });
  if (r.error || r.status !== 0) return out;
  for (const l of r.stdout.split('\n')) { const [o, t, s] = l.split(' '); if (t === 'blob' && out.has(o)) out.set(o, Number(s)); }
  return out;
}

// The first bytes of a blob, without reading the rest.
export function blobHead(dir, oid, bytes = 65536) {
  const r = spawnSync('git', ['-C', dir, '-c', 'safe.directory=*', 'cat-file', 'blob', oid], { env: cleanEnv(), maxBuffer: bytes });
  return r.stdout && r.stdout.length ? r.stdout.subarray(0, bytes) : null;
}
