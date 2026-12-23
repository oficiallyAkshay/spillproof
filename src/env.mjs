// Locations of the private state. Nothing private is named in this repo: the operator sets
//   SPILLPROOF_WORDLIST      path of the salted-hash word list
//   SPILLPROOF_HOME          a private directory; the word list is <home>/secret/wordlist.hashes
//   SPILLPROOF_FINDINGS_DIR  where mode-600 finding records go (default <home>/findings, else a per-user temp dir)
// With neither of the first two set, the word list is <HOME>/.spillproof/wordlist.hashes (the list builder's default
// output). A list that is not there is a finding.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const baseDir = (env = process.env) => env.SPILLPROOF_HOME || null;
export function findingsDir(env = process.env) {
  if (env.SPILLPROOF_FINDINGS_DIR) return env.SPILLPROOF_FINDINGS_DIR;
  const b = baseDir(env);
  return b ? path.join(b, 'findings') : path.join(os.tmpdir(), `spillproof-findings-${typeof process.getuid === 'function' ? process.getuid() : 'user'}`);
}
export function wordlistPath(env = process.env) {
  if (env.SPILLPROOF_WORDLIST) return env.SPILLPROOF_WORDLIST;
  const b = baseDir(env);
  if (b) return path.join(b, 'secret', 'wordlist.hashes');
  return env.HOME ? path.join(env.HOME, '.spillproof', 'wordlist.hashes') : null;
}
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
// Where bin/write-privatelist.mjs writes the plain list (SPILLPROOF_PRIVATE_LIST). No default.
export const privateListPath = (env = process.env) => env.SPILLPROOF_PRIVATE_LIST || null;

// Environment handed to every subprocess: nothing inherited except PATH.
// Local commit replacements are off: a push sends the real commits, never their stand-ins.
export function cleanEnv() {
  return { PATH: process.env.PATH || '/usr/bin:/bin:/usr/local/bin', HOME: os.tmpdir(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_NO_REPLACE_OBJECTS: '1', LC_ALL: 'C' };
}
