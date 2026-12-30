// The engine's answers to the app: each part, each sample state, the totals against a count by jq, and what the record holds. All data is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadContract, validate } from '../scripts/contract-lib.mjs';
import { runCheck, ask, ENGINE_PARTS } from '../scripts/engine-check.mjs';
import { writeState, writeBig } from '../scripts/engine-record.mjs';
import { writeActivity, homeOf } from '../src/activity.mjs';
import { readRecord } from '../src/engine.mjs';

const contract = loadContract();
const home = () => fs.mkdtempSync(path.join(os.tmpdir(), 'engine-test-'));
const jq = (filter, file) => { const r = spawnSync('jq', ['-c', '-s', filter, file], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };

for (const part of ENGINE_PARTS) {
  test(`engine-${part}: each answer, in each sample state, matches its schema`, () => {
    assert.deepEqual(runCheck(`engine-${part}`), []);
  });
}

test('a changed field name in an answer fails the schema', () => {
  const h = home(); writeState(h, 'full');
  for (const part of ['status', 'repositories', 'runs']) {
    const doc = ask(h, [part]).doc;
    assert.deepEqual(validate(contract, part, doc), []);
    const [k] = Object.keys(doc).filter((x) => x === 'totals' || x === 'page');
    const renamed = { ...doc, [`${k}_x`]: doc[k] }; delete renamed[k];
    assert.ok(validate(contract, part, renamed).length > 0, part);
  }
});

test('on a sample record each total equals a separate count with jq', () => {
  const h = home(); writeState(h, 'full');
  const file = path.join(h, 'activity.jsonl');
  const s = ask(h, ['status']).doc;
  // The record has 6 readable lines and 2 unreadable ones.
  assert.equal(s.skipped_lines, 2);
  const read = (f) => `[.[]|select(type=="object" and .v==1)]|${f}`;
  const lines = fs.readFileSync(file, 'utf8').split('\n').filter((l) => { try { JSON.parse(l); return JSON.parse(l).v === 1; } catch { return false; } });
  const clean = path.join(h, 'readable.jsonl'); fs.writeFileSync(clean, `${lines.join('\n')}\n`);
  assert.equal(s.totals.runs, jq('length', clean));
  assert.equal(s.totals.repositories_checked, jq('[.[].repository]|unique|length', clean));
  assert.equal(s.totals.leaks_found, jq('[.[].finds[]|select(.state=="new")]|length', clean));
  // Open now: ids whose last state is not fixed.
  assert.equal(s.totals.open_now, jq('[.[].finds[]]|group_by(.id)|map(last)|map(select(.state!="fixed"))|length', clean));
  assert.equal(s.open_leaks.length, s.totals.open_now);
  assert.equal(s.totals.by_kind.find((k) => k.kind === 'key').count, jq('[.[].finds[]|select(.state=="new" and (.rule|test("key")))]|length', clean));
  const r = ask(h, ['repositories']).doc;
  assert.equal(r.totals.repositories, jq('[.[].repository]|unique|length', clean));
  const runs = ask(h, ['runs', '--page-size', '100']).doc;
  assert.equal(runs.page.total, jq('length', clean));
  assert.equal(runs.runs.length, jq('length', clean));
  assert.equal(runs.runs.reduce((n, x) => n + (x.finds.total || 0), 0), jq('[.[].finds[]|select(.state!="fixed")]|length', clean));
});

test('the totals follow the states the writer records: a refused push, then a clean one, leaves nothing open', () => {
  const h = home();
  const base = { home: h, dir: '', url: 'https://example.invalid/acme/sample-lib.git', step: 'push', ms: 5, public: null, places: ['src/a.txt'] };
  writeActivity({ ...base, result: 'refused', finds: [{ rule: 'private-word', place: 'src/a.txt' }] }, Date.now() - 2000);
  assert.equal(ask(h, ['status']).doc.totals.open_now, 1);
  assert.equal(ask(h, ['repositories']).doc.repositories[0].state, 'leak_open');
  writeActivity({ ...base, result: 'passed', finds: [] }, Date.now() - 1000);
  const s = ask(h, ['status']).doc;
  assert.deepEqual([s.totals.open_now, s.totals.leaks_found, s.leaking_now.state, s.open_leaks.length], [0, 1, 'no', 0]);
  assert.equal(ask(h, ['repositories']).doc.repositories[0].state, 'clear');
});

test('a line it cannot read is skipped and counted, and a clean record counts none', () => {
  const h = home(); writeState(h, 'thin');
  assert.equal(ask(h, ['status']).doc.skipped_lines, 0);
  fs.appendFileSync(path.join(h, 'activity.jsonl'), 'half a line\n{"v":1}\n[1]\n');
  const r = ask(h, ['status']);
  assert.equal(r.doc.skipped_lines, 3); assert.equal(r.doc.totals.runs, 1); assert.match(r.err, /3 unreadable/);
  assert.equal(readRecord(h).skipped, 3);
});

test('a failure prints the error shape, ends non-zero and prints no stack trace', () => {
  const h = home();
  const r = ask(h, ['status', '--from', '2026-12-02T00:00:00Z', '--to', '2026-12-01T00:00:00Z']);
  assert.notEqual(r.code, 0);
  assert.equal(r.doc.error.code, 'range_invalid');
  assert.doesNotMatch(r.err, /\n\s+at /);
});

test('no record, no network: the answers read the folder only', () => {
  const h = home();
  const s = ask(h, ['status']).doc;
  assert.equal(s.totals.unknown_reason, 'no_record'); assert.equal(s.leaking_now.state, 'unknown');
  assert.equal(ask(h, ['report']).doc.totals.unknown_reason, 'no_record');
  assert.equal(ask(h, ['report']).doc.state, 'none');
  assert.equal(ask(h, ['report']).doc.run_id, null);
  assert.equal(ask(h, ['repositories']).doc.totals.repositories, 0);
});

test('a record of 90 days answers status', () => {
  const h = home();
  const n = writeBig(h, 90, 60, 20);
  const s = ask(h, ['status', '--from', new Date(Date.now() - 91 * 86400000).toISOString(), '--to', new Date().toISOString()]).doc;
  assert.deepEqual(validate(contract, 'status', s), []);
  assert.equal(s.totals.runs, n);
  assert.equal(s.totals.open_now, s.open_leaks.length);
});

test('every real record of this machine gives valid answers', () => {
  const homes = new Set([homeOf(process.env), path.join(os.homedir(), '.spillproof')].filter(Boolean));
  let records = 0;
  for (const h of homes) {
    if (!fs.existsSync(path.join(h, 'activity.jsonl'))) continue;
    records += 1;
    for (const part of ['status', 'repositories', 'runs', 'rules', 'report']) {
      const r = ask(h, [part], { SPILLPROOF_HOME: h });
      assert.equal(r.code, 0, `${part}: ${r.err}`);
      assert.deepEqual(validate(contract, part, r.doc), [], part);
    }
  }
  console.log(`real records checked: ${records}`);
});
