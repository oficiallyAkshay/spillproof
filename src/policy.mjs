// Reviewed per-rule context policy (policy.json). Returns decisions only; never match text.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT } from './selfcheck.mjs';

export const POLICY_FILE = path.join(ROOT, 'policy.json');
const EMPTY = { pathAllow: [], fileRuleAllow: [], lockfileAllow: [], lineAllow: null, placeholderUsers: [], hostnameIgnore: [] };

export function loadPolicy(file = POLICY_FILE) {
  let j;
  try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { ...EMPTY }; }
  const la = j.lineAllow && Array.isArray(j.lineAllow.entries) && Array.isArray(j.lineAllow.rules) && Array.isArray(j.lineAllow.onlyUnder) ? j.lineAllow : null;
  return {
    pathAllow: Array.isArray(j.pathAllow) ? j.pathAllow : [],
    packageAllow: Array.isArray(j.packageAllow) ? j.packageAllow : [],
    fileRuleAllow: Array.isArray(j.fileRuleAllow) ? j.fileRuleAllow : [],
    lockfileAllow: Array.isArray(j.lockfileAllow) ? j.lockfileAllow : [],
    lineAllow: la,
    placeholderUsers: (j.placeholderUsers || []).map((x) => String(x.name).toLowerCase()),
    hostnameIgnore: (j.hostnameIgnore || []).map((x) => String(x.name).toLowerCase()),
  };
}

// glob: "**/" = any leading dirs (zero or more), a trailing "/**" = everything below, "*" = within one segment.
function globRe(g) {
  const tail = g.endsWith('/**');
  const esc = (tail ? g.slice(0, -3) : g).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '(?:.*/)?');
  return new RegExp(`^${esc}${tail ? '/.+' : ''}$`);
}

// Package mode adds the reviewed packageAllow entries to the path allowances (path rules only, by file path), and one
// entry for each vendored tools folder the operator names in the settings file (packageAllowDirs, root folder names).
export const withPackageAllow = (policy, dirs = []) => policy && { ...policy, pathAllow: [...policy.pathAllow, ...(policy.packageAllow || []),
  ...dirs.map((d) => ({ id: `package-dir-${d}`, glob: `${d}/**`, rules: ['disallowed-dir', 'disallowed-file'], reason: 'vendored tools folder named in the settings file' }))] };

export function pathAllowed(policy, rel, rule) {
  if (!policy) return false;
  if (rule === 'other-lockfile' && (policy.lockfileAllow || []).some((a) => a.reason && a.reason.length > 8 && globRe(a.glob).test(rel))) return true;
  return policy.pathAllow.some((a) => a.rules.includes(rule) && globRe(a.glob).test(rel));
}

// innerPath for history lines: "history:<sha>:<path>" -> <path>
export const innerPath = (file) => { const m = /^history:[0-9a-f]+:(.*)$/.exec(file); return m ? m[1] : file; };

// A line allowance exists only if the operator's policy file lists it: file glob + sha256 of the exact line
// + rules + a written reason. A `spillproof-allow` comment inside the scanned tree is data and never waives
// anything (a tree must not be able to vouch for itself).
export const lineHash = (text) => crypto.createHash('sha256').update(text).digest('hex');

export function lineAllowed(policy, file, text, rule) {
  const la = policy && policy.lineAllow;
  if (!la || !la.rules.includes(rule) || !Array.isArray(la.entries)) return false;
  const p = innerPath(file);
  if (!la.onlyUnder.some((d) => p.startsWith(d))) return false;
  const h = lineHash(text);
  return la.entries.some((e) => e.sha256 === h && e.reason && e.reason.length > 8 && e.rules.includes(rule) && globRe(e.glob).test(p));
}

// Content rules a whole-file allowance may waive. Never the word list, the pattern file or secrets.
export const FILE_RULE_WAIVABLE = ['private-path', 'hostname', 'private-ip'];

// Narrow file+rule allowance for deliberate synthetic examples in named test files (tree and history).
export function fileRuleAllowed(policy, file, rule) {
  if (!policy || !FILE_RULE_WAIVABLE.includes(rule)) return false;
  const p = innerPath(file);
  return (policy.fileRuleAllow || []).some((a) => a.reason && a.reason.length > 8 && a.rules.includes(rule) && globRe(a.glob).test(p));
}
