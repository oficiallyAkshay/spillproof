// Frozen fixtures: fixtures.sha256 lists "<sha256>  <relative path>" for every file under
// fixtures/, fixtures-a2/, fixtures-j2b/ and reviewer/calibration/. The check fails on any changed, missing or extra file.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FROZEN_DIRS = ['fixtures', 'fixtures-a2', 'fixtures-j2b', 'reviewer/calibration'];

const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

function all(root, rel) {
  const base = path.join(root, rel); const out = [];
  if (!fs.existsSync(base)) return out;
  (function rec(r) {
    for (const e of fs.readdirSync(path.join(root, r), { withFileTypes: true })) {
      const x = `${r}/${e.name}`;
      if (e.isDirectory()) rec(x); else out.push(x);
    }
  })(rel);
  return out;
}

export function computeFrozen(root = ROOT) {
  return FROZEN_DIRS.flatMap((d) => all(root, d)).sort().map((f) => `${sha(path.join(root, f))}  ${f}`);
}

export function freeze(root = ROOT) {
  fs.writeFileSync(path.join(root, 'fixtures.sha256'), `${computeFrozen(root).join('\n')}\n`);
}

// An installed package ships no fixtures (package.json "files"): its gate has nothing frozen to check.
export const hasFixtures = (root = ROOT) => fs.existsSync(path.join(root, 'fixtures.sha256')) || FROZEN_DIRS.some((d) => fs.existsSync(path.join(root, d)));

// Returns the list of relative paths that differ (empty = intact).
export function verifyFrozen(root = ROOT) {
  const file = path.join(root, 'fixtures.sha256');
  if (!fs.existsSync(file)) return ['fixtures.sha256'];
  const want = new Map(fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => { const [h, ...p] = l.split('  '); return [p.join('  '), h]; }));
  const have = new Map(computeFrozen(root).map((l) => { const [h, ...p] = l.split('  '); return [p.join('  '), h]; }));
  const bad = [];
  for (const [p, h] of want) if (have.get(p) !== h) bad.push(p);
  for (const p of have.keys()) if (!want.has(p)) bad.push(p);
  return bad.sort();
}
