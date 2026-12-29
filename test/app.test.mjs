// The app part stands alone: its types come from the contract, and the app and the engine do not cross.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate, checkTypes, TYPES_FILE } from '../scripts/app-types.mjs';
import { checkBoundary } from '../scripts/app-boundary.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'app-'));
const put = (root, rel, text) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), text); };
// A copy of the contract and the generated file, to change without touching the real ones.
function copy() {
  const root = tmp();
  fs.cpSync(path.join(ROOT, 'contract'), path.join(root, 'contract'), { recursive: true });
  put(root, TYPES_FILE, fs.readFileSync(path.join(ROOT, TYPES_FILE), 'utf8'));
  return root;
}

test('the app types are what the schemas give now', () => {
  assert.deepEqual(checkTypes(), []);
});

test('a type for each part, each closed list and each unknown shape is written', () => {
  const swift = generate();
  for (const t of ['Status', 'Repositories', 'Runs', 'Rules', 'Report', 'ActionsRequest', 'ActionsResponse', 'ErrorAnswer', 'Finds', 'TimeOrUnknown', 'UnknownReason', 'Kind', 'NextStep', 'RepoState']) {
    assert.match(swift, new RegExp(`public (?:struct|enum) ${t}\\b`), t);
  }
  for (const code of ['engine_unavailable', 'bad_request', 'range_invalid', 'unknown_run', 'version_unsupported', 'internal_fault']) assert.ok(swift.includes(`"${code}"`), code);
  assert.equal(generate(), swift);
});

test('a change of a schema that is not written to the app types fails the check', () => {
  const root = copy();
  assert.deepEqual(checkTypes(root), []);
  const file = path.join(root, 'contract/common.schema.json');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('"old_history", ', '"old_history", "new_kind", '));
  assert.deepEqual(checkTypes(root), [`${TYPES_FILE} is out of date: run node scripts/app-types.mjs`]);
});

test('a hand edit of the generated file fails the check, and a missing file too', () => {
  const root = copy();
  fs.appendFileSync(path.join(root, TYPES_FILE), 'public struct ByHand {}\n');
  assert.equal(checkTypes(root).length, 1);
  fs.rmSync(path.join(root, TYPES_FILE));
  assert.equal(checkTypes(root).length, 1);
});

test('the app folder holds no hand-typed copy of a contract type', () => {
  const swift = generate();
  const names = [...swift.matchAll(/^public (?:struct|enum|typealias) (\w+)/gm)].map((m) => m[1]);
  assert.ok(names.length > 40);
  for (const file of ['Client.swift', 'Sources.swift']) {
    const text = fs.readFileSync(path.join(ROOT, 'app/Sources/SpillproofKit', file), 'utf8');
    for (const n of names) assert.doesNotMatch(text, new RegExp(`^\\s*(?:public )?(?:struct|enum|typealias) ${n}\\b`, 'm'), `${file} types ${n} by hand`);
  }
});

test('the app and the engine of this repository do not cross', () => {
  assert.deepEqual(checkBoundary(), []);
});

test('a planted import of src/ or bin/ in the app fails the check', () => {
  for (const line of ['// ../src/gate.mjs', 'let p = "../../bin/spillproof.mjs"', 'run("node src/cli.mjs")']) {
    const root = tmp();
    put(root, 'app/Sources/SpillproofKit/Plant.swift', `import Foundation\n${line}\n`);
    const problems = checkBoundary(root);
    assert.equal(problems.length, 1, line);
    assert.match(problems[0], /^app\/Sources\/SpillproofKit\/Plant\.swift:2: the app uses /);
  }
});

test('a planted read of the engine\'s own folder or log in the app fails the check', () => {
  for (const line of [`let dir = "${['~', '.spillproof'].join('/')}"`, 'let f = home + "/.spillproof/activity.jsonl"', 'let log = "activity.jsonl"']) {
    const root = tmp();
    put(root, 'app/Sources/SpillproofKit/Plant.swift', `import Foundation\n${line}\n`);
    assert.equal(checkBoundary(root).length, 1, line);
  }
});

test('a planted import of app/ in the engine fails the check', () => {
  for (const line of ["import x from '../app/tool.mjs';", "const x = await import('../app/tool.mjs');", "const x = require('../../app/tool.cjs');", "const p = path.join(here, '../app/Package.swift');"]) {
    const root = tmp();
    put(root, 'src/plant.mjs', `${line}\n`);
    const problems = checkBoundary(root);
    assert.equal(problems.length, 1, line);
    assert.match(problems[0], /^src\/plant\.mjs:1: the engine /);
  }
  const root = tmp();
  put(root, 'bin/plant.mjs', "import './../app/x.mjs';\n");
  assert.equal(checkBoundary(root).length, 1);
});

test('what the two sides may share passes: the contract, and a name that only looks alike', () => {
  const root = tmp();
  put(root, 'app/Sources/SpillproofKit/Ok.swift', 'let samples = "contract/samples"\nlet name = "spillproof"\n');
  put(root, 'src/ok.mjs', "import fs from 'node:fs';\nimport x from './other.mjs';\nconst c = '../contract/status.schema.json';\nconst a = 'a happy app/ idea';\n");
  assert.deepEqual(checkBoundary(root), []);
});

test('CI runs the three named steps of the app on its own, with the engine removed', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  const job = ci.slice(ci.indexOf('\n  app-alone:'));
  const names = [...job.matchAll(/- name: (app-alone-[a-z-]+)/g)].map((m) => m[1]);
  assert.deepEqual(names.filter((n) => n.startsWith('app-alone-')), ['app-alone-no-crossing', 'app-alone-types', 'app-alone-builds', 'app-alone-tests']);
  assert.ok(job.indexOf('app-alone-no-crossing') < job.indexOf('rm -rf'));
  assert.ok(job.indexOf('rm -rf') < job.indexOf('name: app-alone-builds'));
  assert.match(job, /rm -rf [^\n]*\bsrc\b[^\n]*\bbin\b/);
  assert.match(ci, /needs: \[[^\]]*\bapp-alone\b/);
});
