// One named check of the engine's answers: each answer, in each sample state, runs through the real command and is held to its schema
// and to the totals rules of the contract.
//   node scripts/engine-check.mjs engine-status   (engine-repositories, engine-runs, engine-rules, engine-report, engine-actions, engine-error)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadContract, validate, sumProblems } from './contract-lib.mjs';
import { RECORD_STATES, writeState } from './engine-record.mjs';
import { runEngine, errorOf, ERROR_CODES } from '../src/engine.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ENGINE_PARTS = ['status', 'repositories', 'runs', 'rules', 'report', 'actions', 'error'];

// Runs the real command. -> { code, doc, err } where doc is the one JSON document on standard output.
export function ask(home, args, env = {}) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), '--engine', ...args], { encoding: 'utf8', env: { PATH: process.env.PATH, SPILLPROOF_HOME: home, ...env } });
  let doc = null;
  try { doc = JSON.parse(r.stdout); } catch { /* reported by the caller */ }
  return { code: r.status, doc, err: r.stderr, out: r.stdout };
}

const home = () => fs.mkdtempSync(path.join(os.tmpdir(), 'engine-check-'));
const KEY = '00000000000000a1';

export function runCheck(name) {
  const part = name.replace(/^engine-/, '');
  if (!name.startsWith('engine-') || !ENGINE_PARTS.includes(part)) return [`unknown check ${name}`];
  const c = loadContract();
  const problems = [];
  const hold = (label, schemaPart, r, { sums = true, code = 0 } = {}) => {
    if (r.code !== code) problems.push(`${label}: ended with code ${r.code}, not ${code}`);
    if (!r.doc || r.out.trim().split('\n').length !== 1) { problems.push(`${label}: standard output is not one JSON document`); return; }
    if (/\n\s+at /.test(r.err)) problems.push(`${label}: a stack trace on standard error`);
    for (const e of validate(c, schemaPart, r.doc)) problems.push(`${label}: ${e}`);
    if (sums && !problems.length) for (const e of sumProblems(schemaPart, r.doc)) problems.push(`${label}: ${e}`);
  };
  if (['status', 'repositories', 'runs'].includes(part)) {
    for (const state of RECORD_STATES) {
      const h = home(); writeState(h, state);
      let r = ask(h, [part, ...(part === 'runs' ? ['--page-size', '2'] : [])]);
      hold(`${part}/${state}`, part, r);
      // Every page of the history is held to the schema, and the pages together hold every check once.
      if (part === 'runs') {
        const seen = []; let n = 0;
        while (r.doc && !problems.length) {
          seen.push(...r.doc.runs.map((x) => x.id));
          const cur = r.doc.page.next_cursor; if (!cur || ++n > 20) break;
          r = ask(h, ['runs', '--page-size', '2', '--cursor', cur]); hold(`runs/${state} page ${n + 1}`, 'runs', r);
        }
        if (!problems.length && new Set(seen).size !== seen.length) problems.push(`runs/${state}: a check is on two pages`);
      }
      fs.rmSync(h, { recursive: true, force: true });
    }
  } else if (part === 'rules') {
    const h = home();
    hold('rules/list in use', 'rules', ask(h, ['rules'], { SPILLPROOF_PRIVATE_LIST_COMMAND: 'sample-list' }));
    hold('rules/list unknown', 'rules', ask(h, ['rules']));
    fs.rmSync(h, { recursive: true, force: true });
  } else if (part === 'report') {
    const h = home(); writeState(h, 'full');
    hold('report/no report yet', 'report', ask(h, ['report']));
    fs.rmSync(h, { recursive: true, force: true });
  } else if (part === 'actions') {
    const h = home();
    for (const a of ['stop', 'join']) {
      const r = ask(h, ['actions', '--action', a, '--key', KEY]);
      hold(`actions/${a}`, 'actions', r);
      if (JSON.stringify(ask(h, ['actions', '--action', a, '--key', KEY]).doc.run_id) !== JSON.stringify(r.doc?.run_id)) problems.push(`actions/${a}: the same key got another answer`);
    }
    hold('actions/start', 'error', ask(h, ['actions', '--action', 'start', '--key', KEY]), { code: 1 });
    fs.rmSync(h, { recursive: true, force: true });
  } else {
    const h = home(); writeState(h, 'full');
    const want = (label, args, code, env) => {
      const r = ask(h, args, env); hold(label, 'error', r, { code: 1 });
      if (r.doc?.error?.code !== code) problems.push(`${label}: answered ${r.doc?.error?.code}, not ${code}`);
    };
    want('error/unknown part', ['nothing'], 'bad_request');
    want('error/bad key', ['actions', '--action', 'stop', '--key', 'x'], 'bad_request');
    want('error/bad cursor', ['runs', '--cursor', 'zz'], 'bad_request');
    want('error/bad page size', ['runs', '--page-size', '0'], 'bad_request');
    want('error/bad time', ['status', '--from', 'yesterday'], 'bad_request');
    want('error/range ends before it starts', ['status', '--from', '2026-12-02T00:00:00Z', '--to', '2026-12-01T00:00:00Z'], 'range_invalid');
    want('error/start cannot run', ['actions', '--action', 'start', '--key', KEY], 'engine_unavailable');
    // A fault inside the engine is answered as internal_fault, never as a stack trace.
    const f = runEngine({ part: 'status' }, { env: { SPILLPROOF_HOME: h }, now: Number.NaN });
    const doc = JSON.parse(f.out);
    if (f.code === 0 || doc.error?.code !== 'internal_fault' || /\n\s+at /.test(f.err + f.out)) problems.push('error/internal fault: not answered as internal_fault');
    // Every code of the contract has its fixed sentence and step.
    for (const code of ERROR_CODES) for (const e of validate(c, 'error', errorOf(code, Date.UTC(2026, 11, 20)))) problems.push(`error/${code}: ${e}`);
    fs.rmSync(h, { recursive: true, force: true });
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const name = process.argv[2] || '';
  const problems = runCheck(name);
  for (const p of problems) console.error(`${name}: ${p}`);
  if (problems.length) process.exit(1);
  console.log(`${name}: every answer matches its schema`);
}
