// Planted-leak self-check: runs the real gate over the nine frozen leak fixtures (each laid over the clean
// tree) and requires every fixture to produce its expected rule id, nine distinct ids in all. A gate that
// stopped catching a class of leak fails here, which a hash comparison of the fixtures cannot show.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runGate } from './gate.mjs';
import { ROOT } from './selfcheck.mjs';
import { git } from './files.mjs';

const SELF_ID = { name: 'test-bot', email: 'test-bot@users.noreply.github.com' };

function gitRun(cwd, args, id) {
  const env = { GIT_AUTHOR_NAME: id.name, GIT_AUTHOR_EMAIL: id.email, GIT_COMMITTER_NAME: id.name, GIT_COMMITTER_EMAIL: id.email };
  const r = git(cwd, ['-c', 'commit.gpgsign=false', ...args], { env });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed`);
}

function build(root, name, scratch) {
  const dir = fs.mkdtempSync(path.join(scratch, 'plant-'));
  const fx = path.join(root, 'fixtures');
  fs.cpSync(path.join(fx, 'clean', 'tree'), dir, { recursive: true });
  if (name) fs.cpSync(path.join(fx, 'leaks', name, 'tree'), dir, { recursive: true });
  const idf = name ? path.join(fx, 'leaks', name, 'identity.json') : null;
  const id = idf && fs.existsSync(idf) ? JSON.parse(fs.readFileSync(idf, 'utf8')) : SELF_ID;
  gitRun(dir, ['init', '-q', '-b', 'main'], id); gitRun(dir, ['add', '-A', '-f'], id); gitRun(dir, ['commit', '-q', '-m', 'add files'], id);
  return dir;
}

// Returns { ok, fixtures, distinctRules, problems: [string], faults: [string] } (problems carry fixture names and rule ids only).
export function plantedLeakCheck({ root = ROOT, gate = runGate } = {}) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-self-'));
  const problems = []; const faults = new Set(); const expected = new Set(); let fixtureCount = 0;
  try {
    const leaks = fs.readdirSync(path.join(root, 'fixtures', 'leaks')).sort();
    fixtureCount = leaks.length;
    if (leaks.length !== 9) problems.push(`expected 9 planted leaks, found ${leaks.length}`);
    const opts = () => ({ findingsDir: fs.mkdtempSync(path.join(scratch, 'find-')), testWordlist: path.join(root, 'fixtures', 'test-wordlist.hashes'), noRealWordlist: true, skipSelfCheck: true, allowedNames: [SELF_ID.name], allowedEmails: [SELF_ID.email] });
    for (const name of leaks) {
      let want;
      try { want = JSON.parse(fs.readFileSync(path.join(root, 'fixtures', 'leaks', name, 'expect.json'), 'utf8')).expect; } catch { problems.push(`${name}: expect.json unreadable`); continue; }
      for (const r of want) expected.add(r);
      const res = gate(build(root, name, scratch), opts());
      if (res.fault) { faults.add(res.fault); continue; }
      const got = new Set(res.findings.map((f) => f.rule));
      if (res.pass) problems.push(`${name}: gate passed a planted leak`);
      for (const r of want) if (!got.has(r)) problems.push(`${name}: rule ${r} not found`);
    }
    if (expected.size !== 9) problems.push(`expected 9 distinct rule ids, found ${expected.size}`);
    const cleanDir = build(root, null, scratch);
    const clean = gate(cleanDir, opts());
    if (clean.fault) faults.add(clean.fault);
        if (!clean.pass && !clean.fault) problems.push(`clean tree: ${[...new Set(clean.findings.map((f) => f.rule))].join(',') || 'did not pass'}`);
  } finally { fs.rmSync(scratch, { recursive: true, force: true }); }
  return { ok: problems.length === 0 && faults.size === 0, fixtures: fixtureCount, distinctRules: expected.size, problems, faults: [...faults] };
}
