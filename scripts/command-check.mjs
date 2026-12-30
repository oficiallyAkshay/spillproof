// The command line of the contract (contract/commands.json) held to the real engine command: every part, with every flag it names, answers
// with its own shape and no error, and the program has the name the contract gives.
//   node scripts/command-check.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runMain } from './contract-lib.mjs';
import { writeState } from './engine-record.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// A value each flag accepts, for the engine to read.
const VALUES = { from: '2026-01-01T00:00:00.000Z', to: '2026-12-31T00:00:00.000Z', page_size: '2', cursor: 'c00000001', action: 'stop', key: '00000000000000a1' };
// A field only the answer of that part holds.
const ANSWER_FIELD = { status: 'totals', repositories: 'repositories', runs: 'runs', rules: 'private_list', report: 'run_id', actions: 'result' };

export function commandProblems(commands) {
  const problems = [];
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  if (!pkg.bin || !(commands.program in pkg.bin)) problems.push(`the program ${commands.program} is not a command of package.json`);
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'command-check-'));
  writeState(home, 'full');
  try {
    for (const part of Object.keys(ANSWER_FIELD)) if (!commands.parts[part]) problems.push(`the contract names no command for ${part}`);
    for (const [part, spec] of Object.entries(commands.parts)) {
      const args = [...commands.prefix, spec.word, ...Object.entries(spec.flags).flatMap(([name, flag]) => [flag, VALUES[name] ?? 'x'])];
      const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), ...args], { encoding: 'utf8', env: { PATH: process.env.PATH, SPILLPROOF_HOME: home } });
      let doc = null;
      try { doc = JSON.parse(r.stdout); } catch { /* reported below */ }
      const label = `${part} (${args.join(' ')})`;
      if (/Unknown option/.test(r.stderr)) problems.push(`${label}: the engine does not know a flag of the contract: ${r.stderr.trim().split('\n')[0]}`);
      else if (!doc) problems.push(`${label}: no JSON answer on standard output`);
      else if (doc.error) problems.push(`${label}: the engine answered ${doc.error.code}`);
      else if (!(ANSWER_FIELD[part] in doc)) problems.push(`${label}: the answer is not a ${part} answer`);
    }
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
  return problems;
}

export function runCheck() {
  return commandProblems(JSON.parse(fs.readFileSync(path.join(ROOT, 'contract', 'commands.json'), 'utf8')));
}

runMain(import.meta.url, runCheck, 'the command line of the contract is the one the engine answers');
