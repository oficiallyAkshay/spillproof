// Reviewed per-rule context policy (policy.json). Returns decisions only; never match text.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './selfcheck.mjs';
import { configFault } from './cli.mjs';

export const POLICY_FILE = path.join(ROOT, 'policy.json');
const EMPTY = { pathAllow: [], lockfileAllow: [] };

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
// The fault of a parsed policy object as one line, or null when it is sound.
export function policyFault(j) {
  if (!isObj(j)) return 'must hold one JSON object';
  for (const k of ['pathAllow', 'packageAllow', 'lockfileAllow']) {
    if (j[k] === undefined) continue;
    if (!Array.isArray(j[k])) return `${k} must be a list`;
    for (const e of j[k]) {
      if (!isObj(e) || typeof e.glob !== 'string') return `a ${k} entry needs a glob`;
      if (k !== 'lockfileAllow' && (!Array.isArray(e.rules) || e.rules.some((r) => typeof r !== 'string'))) return `a ${k} entry needs a rules list`;
    }
  }
  return null;
}

// A policy file that is missing (other than the shipped one) or malformed stops the scan with one line; it never becomes an empty policy.
export function loadPolicy(file = POLICY_FILE) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) {
    if (file === POLICY_FILE && e.code === 'ENOENT') return { ...EMPTY };
    throw configFault(`the policy file cannot be read (${e.code === 'ENOENT' ? 'no such file' : e.code || 'error'})`);
  }
  let j;
  try { j = JSON.parse(text); } catch { throw configFault('the policy file is not valid JSON'); }
  const fault = policyFault(j);
  if (fault) throw configFault(`the policy file ${fault}`);
  return {
    pathAllow: j.pathAllow || [],
    packageAllow: j.packageAllow || [],
    lockfileAllow: j.lockfileAllow || [],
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
