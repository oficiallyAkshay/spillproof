// Locations of the private state. Nothing private is named in this repo: the operator sets
//   SPILLPROOF_HOME          a private directory (settings and finding records)
//   SPILLPROOF_FINDINGS_DIR  where mode-600 finding records go (default <home>/findings, else a per-user temp dir)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const baseDir = (env = process.env) => env.SPILLPROOF_HOME || null;
export function findingsDir(env = process.env) {
  if (env.SPILLPROOF_FINDINGS_DIR) return env.SPILLPROOF_FINDINGS_DIR;
  const b = baseDir(env);
  return b ? path.join(b, 'findings') : path.join(os.tmpdir(), `spillproof-findings-${typeof process.getuid === 'function' ? process.getuid() : 'user'}`);
}
// A wait in milliseconds: the number the variable names (a test sets a short one), else the default.
export function limitMs(name, def, env = process.env) {
  const n = Number(env[name]);
  return Number.isFinite(n) && n > 0 ? n : def;
}
// A push or a commit check must end in under a minute: every wait below is a part of that. The whole run stops reading at DEADLINE_MS.
export const LIST_WAIT_MS = 15000; export const REMOTE_WAIT_MS = 15000; export const SCAN_WAIT_MS = 40000; export const DEADLINE_MS = 55000;
let deadline = null;
export const setDeadline = (ms) => { deadline = Date.now() + ms; };
// The wait left for a step that may take `max` ms: never past the deadline, never under one second.
export const waitLeft = (max) => (deadline === null ? max : Math.max(1000, Math.min(max, deadline - Date.now())));

// The first executable file called `name` in a folder of PATH, else the first of `fallbacks` that exists, else null.
export function findTool(name, fallbacks = [], env = process.env) {
  for (const d of (env.PATH || '').split(path.delimiter).filter(Boolean)) {
    const p = path.join(d, name);
    try { fs.accessSync(p, fs.constants.X_OK); if (fs.statSync(p).isFile()) return p; } catch { /* not here */ }
  }
  if (env.SPILLPROOF_NO_TOOL_FALLBACK) return null; // PATH only: lets a test run on a machine that has the tool in a usual folder
  return fallbacks.find((p) => fs.existsSync(p)) || null;
}
// The first regular file called `name` in a folder of PATH that lacks the execute bit, else null.
export function findNonExecutable(name, env = process.env) {
  for (const d of (env.PATH || '').split(path.delimiter).filter(Boolean)) {
    const p = path.join(d, name);
    try { if (fs.statSync(p).isFile()) { fs.accessSync(p, fs.constants.X_OK); } } catch (e) { if (e.code === 'EACCES') return p; }
  }
  return null;
}

// Environment handed to every subprocess: nothing inherited except PATH.
// Local commit replacements are off: a push sends the real commits, never their stand-ins.
export function cleanEnv() {
  return { PATH: process.env.PATH || '/usr/bin:/bin:/usr/local/bin', HOME: os.tmpdir(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_NO_REPLACE_OBJECTS: '1', LC_ALL: 'C' };
}
