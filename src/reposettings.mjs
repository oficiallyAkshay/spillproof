// The repository's own settings file, read by the gate from the scanned repository: .github/spillproof.json.
// It may name three things (the third, packsOff, turns a rule pack off with a written reason): paths whose folder or file type the allowlist does not know (pathAllow), and public
// commits whose author identity may stay in history (commitAllow). It never waives a content check: secrets, private
// paths, hosts, the word list, image metadata and symlinks stay checked in every file and every commit.
// For a git target the file is read from HEAD, so only a committed file counts (a tree on disk cannot vouch for itself).
import fs from 'node:fs';
import path from 'node:path';
import { OID } from './oid.mjs';
import { git } from './files.mjs';
import { packNames } from './packs.mjs';

export const REPO_SETTINGS_FILE = '.github/spillproof.json';
// The path rules a repository may waive for a path it names. Never secret-file, symlink, other-lockfile, file-too-large or any content rule.
const REPO_WAIVABLE = ['disallowed-dir', 'disallowed-file', 'binary-file'];
const KEYS = new Set(['pathAllow', 'commitAllow', 'packsOff']);
const reasonOk = (e) => typeof e.reason === 'string' && e.reason.trim().length > 8;

// The fault of a parsed settings object as one line (no file text, no path), or null when it is sound.
// The shape faults (not an object, a list that is no list): the file cannot be read as settings at all, so the scan stops with exit 2.
function repoSettingsShape(j) {
  if (!j || typeof j !== 'object' || Array.isArray(j)) return 'must hold one JSON object';
  for (const k of ['pathAllow', 'commitAllow', 'packsOff']) if (j[k] !== undefined && !Array.isArray(j[k])) return `${k} must be a list`;
  return null;
}

export function repoSettingsFault(j) {
  const shape = repoSettingsShape(j);
  if (shape) return shape;
  const unknown = Object.keys(j).filter((k) => !KEYS.has(k));
  if (unknown.length) return `unknown key(s): ${unknown.join(', ')}`;
  for (const e of j.pathAllow ?? []) {
    if (!e || typeof e !== 'object') return 'a pathAllow entry must be an object';
    if (typeof e.glob !== 'string' || !/[A-Za-z0-9]/.test(e.glob) || e.glob.startsWith('/') || e.glob.split('/').includes('..')) return 'a pathAllow glob must name something (letters or digits), relative, with no ..';
    if (!Array.isArray(e.rules) || !e.rules.length || e.rules.some((r) => !REPO_WAIVABLE.includes(r))) return `a pathAllow rules list may hold only: ${REPO_WAIVABLE.join(', ')}`;
    if (!reasonOk(e)) return 'a pathAllow entry needs a written reason';
  }
  for (const e of j.packsOff ?? []) {
    if (!e || typeof e !== 'object' || !packNames().includes(e.pack)) return `a packsOff entry needs a pack: one of ${packNames().join(', ')}`;
    if (!reasonOk(e)) return 'a packsOff entry needs a written reason';
  }
  for (const e of j.commitAllow ?? []) {
    if (!e || typeof e !== 'object' || !OID.test(e.sha || '')) return 'a commitAllow entry needs the full 40-character commit id in lower case';
    if (!reasonOk(e)) return 'a commitAllow entry needs a written reason';
  }
  return null;
}

// -> { pathAllow, commitAllow, fault, present }. A file that cannot be read or is unsound gives a fault and no allowance.
// ref: the commit the file is read from (HEAD by default); the CI run passes the base, so a pull request cannot set its own scan.
export function loadRepoSettings(dir, isGit, ref = 'HEAD') {
  const none = { pathAllow: [], commitAllow: new Set(), packsOff: new Set(), fault: null, present: false };
  let text;
  if (isGit) {
    const exists = git(dir, ['cat-file', '-e', `${ref}:${REPO_SETTINGS_FILE}`]);
    if (exists.status !== 0) return none;
    const r = git(dir, ['show', `${ref}:${REPO_SETTINGS_FILE}`]);
    if (r.error || r.status !== 0) return { ...none, present: true, fault: 'cannot be read' };
    text = r.stdout;
  } else {
    const abs = path.join(dir, REPO_SETTINGS_FILE);
    if (!fs.existsSync(abs)) return none;
    try { text = fs.readFileSync(abs, 'utf8'); } catch { return { ...none, present: true, fault: 'cannot be read' }; }
  }
  let j;
  try { j = JSON.parse(text); } catch { return { ...none, present: true, fault: 'is not valid JSON' }; }
  const shape = repoSettingsShape(j);
  if (shape) return { ...none, present: true, fault: shape, shape: true };
  const fault = repoSettingsFault(j);
  if (fault) return { ...none, present: true, fault };
  return {
    present: true, fault: null,
    pathAllow: (j.pathAllow ?? []).map((e, i) => ({ id: `repo-${i}`, glob: e.glob, rules: e.rules, reason: e.reason })),
    commitAllow: new Set((j.commitAllow ?? []).map((e) => e.sha)),
    packsOff: new Set((j.packsOff ?? []).map((e) => e.pack)),
  };
}
