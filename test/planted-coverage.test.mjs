// Every rule Spillproof names has a planted kind in the planted-leak table, or an exception with its reason.
// The rules are read from rules/public.toml and from the code that refuses a push: a new rule cannot get past this test without a plant.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../src/selfcheck.mjs';
import { KINDS, KIND_NAMES } from './matrix.mjs';

// The rules the code itself names (a path, a person), beside the ones of the rules file.
const CODE_RULES = ['disallowed-file', 'disallowed-dir', 'identity'];
// A rule of the code that is a fault of the tool or of a setup step, not a leak, or that has no plant yet. Each has its reason.
const FAULT = 'a fault of the tool or of a setup step, not a leak';
const EXCEPTIONS = {
  'config-repo-create-denied': FAULT, 'config-repo-declined': FAULT, 'config-repo-missing': FAULT, 'config-repo-not-private': FAULT,
  'config-repo-owner': FAULT, 'config-repo-public': FAULT, 'config-repo-unreadable': FAULT,
  'history-unreadable': FAULT, 'private-list-unreadable': FAULT, 'pattern-file-unreadable': FAULT, 'pattern-invalid': FAULT,
  'tarball-no-files-field': FAULT, 'tarball-pack-error': FAULT,
  'identity-trailer': 'a Co-authored-by line of a commit message, read by the identity check; it has no plant yet',
};

export const rulesInFile = (text) => [...text.matchAll(/^id = "([^"]+)"/gm)].map((m) => m[1]);
export function rulesInCode(dir) {
  const out = new Set();
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.mjs')) for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/\brule: '([a-z][a-z0-9-]*)'/g)) out.add(m[1]);
  return [...out];
}
// -> the rules that have neither a planted kind nor an exception with a reason
export const unplanted = (rules, kinds, exceptions) => rules.filter((id) => !Object.values(kinds).some((k) => k.rule === id) && !(typeof exceptions[id] === 'string' && exceptions[id].length > 10));

const ALL = [...new Set([...rulesInFile(fs.readFileSync(path.join(ROOT, 'rules', 'public.toml'), 'utf8')), ...CODE_RULES, ...rulesInCode(path.join(ROOT, 'src'))])].sort();

test('every rule of the rules file and of the code has a planted kind or an exception with its reason', () => {
  assert.ok(ALL.length >= 40, `read only ${ALL.length} rules`);
  assert.deepEqual(unplanted(ALL, KINDS, EXCEPTIONS), []);
});

test('a rule with no planted kind and no reason is reported', () => {
  const fake = ['brand-new', 'rule'].join('-');
  assert.deepEqual(unplanted([...ALL, fake], KINDS, EXCEPTIONS), [fake]);
  assert.deepEqual(unplanted([fake], KINDS, { [fake]: 'x' }), [fake], 'a one-word reason is no reason');
  assert.deepEqual(unplanted([fake], KINDS, { [fake]: 'it holds no leak and says so here' }), []);
});

test('an exception names a rule that exists, and the rule has no planted kind beside it', () => {
  for (const id of Object.keys(EXCEPTIONS)) {
    assert.ok(ALL.includes(id), `${id} is not a rule any more`);
    assert.ok(!Object.values(KINDS).some((k) => k.rule === id), `${id} has a kind: drop the exception`);
  }
});

test('each rule of the rules file and the three of the code has a look-alike that must pass', () => {
  const rules = new Set([...rulesInFile(fs.readFileSync(path.join(ROOT, 'rules', 'public.toml'), 'utf8')), ...CODE_RULES]);
  const bare = [...rules].filter((id) => !KIND_NAMES.some((n) => KINDS[n].rule === id && KINDS[n].lookalikes.length > 0) && !EXCEPTIONS[id]);
  assert.deepEqual(bare, []);
});
