// Old and new meet: the app and the engine update at different times. Named checks of what an older partner can still read.
//   node scripts/compat.mjs contract-compat         the contract against the last released one: a removed, renamed or retyped field needs a new major version
//   node scripts/compat.mjs old-app-newer-engine    a client of the last released contract reads every answer of the newest engine
// The other cases of the old app (a new field, a new state, a newer major version, no engine) are tests of the app: app/Tests.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PARTS, loadContract, validate, deref, runMain } from './contract-lib.mjs';
import { RECORD_STATES, writeState } from './engine-record.mjs';
import { ask } from './engine-check.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LAST_RELEASE = path.join(ROOT, 'contract', 'last-release');
const CHECKS = ['contract-compat', 'old-app-newer-engine'];

export const majorOf = (c) => c.schemas.common.$defs.version.properties.major.const;

// Every field path of a schema (all its shapes) with what it may hold: its types, its closed list and its fixed value.
export function shape(contract, part) {
  const out = new Map();
  const note = (p, n) => {
    const e = out.get(p) || { types: new Set(), enum: null, const: undefined };
    for (const t of [].concat(n.type || [])) e.types.add(t);
    if (n.enum) e.enum = new Set([...(e.enum || []), ...n.enum.map((x) => JSON.stringify(x))]);
    if ('const' in n) { e.types.add(`const ${JSON.stringify(n.const)}`); }
    out.set(p, e);
  };
  const walk = (n0, file, prefix) => {
    const [n, f] = deref(n0, file, contract.schemas);
    note(prefix, n);
    for (const b of [...(n.oneOf || []), ...(n.anyOf || [])]) walk(b, f, prefix);
    if (n.items) walk(n.items, f, `${prefix}[]`);
    for (const [k, v] of Object.entries(n.properties || {})) walk(v, f, prefix ? `${prefix}.${k}` : k);
  };
  walk(contract.schemas[part], part, '');
  return out;
}

// The problems of a contract against an older one of the same major version: what an older reader could no longer read.
export function breaking(older, newer) {
  if (majorOf(newer) > majorOf(older)) return [];
  const p = [];
  if (majorOf(newer) < majorOf(older)) p.push(`the major version went down: ${majorOf(older)} to ${majorOf(newer)}`);
  for (const part of PARTS) {
    const was = shape(older, part);
    const now = shape(newer, part);
    for (const [field, a] of was) {
      const b = now.get(field);
      if (!b) { p.push(`${part}: field ${field || '(the answer)'} is removed or renamed`); continue; }
      const lost = [...a.types].filter((t) => !b.types.has(t));
      if (lost.length) p.push(`${part}: field ${field || '(the answer)'} is retyped: ${lost.join(', ')} no longer allowed`);
      if (a.enum) for (const v of a.enum) if (!b.enum?.has(v)) p.push(`${part}: field ${field} no longer allows ${v}`);
    }
  }
  return p;
}

const home = () => fs.mkdtempSync(path.join(os.tmpdir(), 'compat-'));

// Every answer of the real engine command, in every sample state, read by the client of the last released contract.
export function oldReaderProblems(older) {
  const p = [];
  const read = (label, part, doc) => {
    if (!doc) { p.push(`${label}: no answer`); return; }
    if (doc.error) part = 'error';
    // A state the older list lacks is shown as unknown by the older app, never as clean (old-app-new-state, a test of app/Tests).
    if (part === 'report' && !older.schemas.report.properties.state.enum.includes(doc.state)) return;
    for (const e of validate(older, part, doc, { open: true })) p.push(`${label}: ${e}`);
  };
  for (const state of RECORD_STATES) {
    const h = home(); writeState(h, state);
    for (const part of ['status', 'repositories', 'runs', 'report']) read(`${part}/${state}`, part, ask(h, [part]).doc);
    fs.rmSync(h, { recursive: true, force: true });
  }
  const h = home();
  read('rules/list in use', 'rules', ask(h, ['rules'], { SPILLPROOF_PRIVATE_LIST_COMMAND: 'sample-list' }).doc);
  read('rules/list unknown', 'rules', ask(h, ['rules']).doc);
  for (const a of ['stop', 'join']) read(`actions/${a}`, 'actions', ask(h, ['actions', '--action', a, '--key', '00000000000000a1']).doc);
  read('error/bad request', 'error', ask(h, ['nothing']).doc);
  fs.rmSync(h, { recursive: true, force: true });
  return p;
}

export function runCheck(name) {
  if (!CHECKS.includes(name)) return [`unknown check ${name}`];
  const older = loadContract(LAST_RELEASE, { schemasOnly: true });
  if (name === 'contract-compat') return breaking(older, loadContract());
  return oldReaderProblems(older);
}

runMain(import.meta.url, runCheck, 'an older partner still reads it');
