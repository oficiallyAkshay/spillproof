import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { cleanEnv } from './env.mjs';

export function git(dir, args, opts = {}) {
  return spawnSync('git', ['-C', dir, '-c', 'core.hooksPath=/dev/null', '-c', 'safe.directory=*', ...args], { env: { ...cleanEnv(), ...opts.env }, encoding: opts.buffer ? 'buffer' : 'utf8', input: opts.input, maxBuffer: 1 << 30 });
}

// Reads many blobs with one `git cat-file --batch`. Returns a Map oid -> Buffer; an oid that is missing, is not a blob,
// or comes after the point where the output stops matching the request (a failed read ends the process) maps to null.
export function readBlobs(dir, oids) {
  const out = new Map(oids.map((o) => [o, null]));
  if (!oids.length) return out;
  const r = git(dir, ['cat-file', '--batch'], { buffer: true, input: Buffer.from(`${oids.join('\n')}\n`) });
  if (r.error || !r.stdout) return out;
  const b = r.stdout; let pos = 0;
  for (const oid of oids) {
    const nl = b.indexOf(10, pos);
    if (nl < 0) break;
    const [name, type, size] = b.toString('latin1', pos, nl).split(' ');
    if (name !== oid) break;
    if (type === 'missing') { pos = nl + 1; continue; }
    const n = Number(size); const end = nl + 1 + n;
    if (!/^\d+$/.test(size || '') || b[end] !== 10) break;
    if (type === 'blob') out.set(oid, b.subarray(nl + 1, end));
    pos = end + 1;
  }
  return out;
}

export const isGitRepo = (dir) => fs.existsSync(path.join(dir, '.git'));

// All files present in the working tree (relative, posix), skipping .git and node_modules contents.
export function walk(dir, skip = ['.git', 'node_modules']) {
  const out = [];
  (function rec(rel) {
    for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { if (!skip.includes(e.name)) rec(r); else if (e.name === 'node_modules') out.push(`${r}/`); }
      else out.push(r);
    }
  })('');
  return out.sort();
}

// Files git would consider part of the tree (tracked or untracked-not-ignored), existing on disk.
export function gitFiles(dir) {
  const r = git(dir, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']);
  if (r.status !== 0) return null;
  return [...new Set(r.stdout.split('\0').filter(Boolean))].filter((f) => { try { fs.lstatSync(path.join(dir, f)); return true; } catch { return false; } }).sort();
}

export function isBinary(buf) {
  const n = Math.min(buf.length, 8192);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return true;
  return false;
}
