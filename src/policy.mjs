// Reviewed per-rule context policy (policy.json). Returns decisions only; never match text.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './selfcheck.mjs';

export const POLICY_FILE = path.join(ROOT, 'policy.json');
const EMPTY = { pathAllow: [], lockfileAllow: [] };

export function loadPolicy(file = POLICY_FILE) {
  let j;
  try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { ...EMPTY }; }
  return {
    pathAllow: Array.isArray(j.pathAllow) ? j.pathAllow : [],
    packageAllow: Array.isArray(j.packageAllow) ? j.packageAllow : [],
    lockfileAllow: Array.isArray(j.lockfileAllow) ? j.lockfileAllow : [],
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
