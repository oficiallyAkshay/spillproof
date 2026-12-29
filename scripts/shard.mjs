// Splits the test files into parts that run at the same time, and checks that the parts add up to the whole suite.
//   node scripts/shard.mjs list <index> <count>   the test files of part <index> (1-based), one per line
//   node scripts/shard.mjs check <count>          every test file is in exactly one part, and no part is empty
// Balance: test/timings.json holds seconds per file (a file it lacks counts by its size), and the heaviest file goes first
// into the lightest part. The partition is a pure function of the file list and the timings, so each part agrees with the others.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEST_DIR = path.join(ROOT, 'test');

// These three suites run as their own jobs of the ci workflow (stops, refuses, push-time), so the parts skip them.
export const OWN_JOBS = ['test/pushtime.test.mjs', 'test/refuses.test.mjs', 'test/stops.test.mjs'];

export function testFiles(dir = TEST_DIR) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.test.mjs') && !OWN_JOBS.includes(`test/${f}`)).sort().map((f) => `test/${f}`);
}

export function weights(files, dir = TEST_DIR) {
  let timings = {};
  try { timings = JSON.parse(fs.readFileSync(path.join(dir, 'timings.json'), 'utf8')); } catch { /* no timings: sizes only */ }
  return Object.fromEntries(files.map((f) => {
    const t = timings[f];
    if (typeof t === 'number') return [f, t];
    return [f, Math.max(1, fs.statSync(path.join(dir, '..', f)).size / 4000)];
  }));
}

export function partition(files, count, w = weights(files)) {
  const parts = Array.from({ length: count }, () => ({ files: [], load: 0 }));
  for (const f of [...files].sort((a, b) => w[b] - w[a] || (a < b ? -1 : 1))) {
    const lightest = parts.reduce((m, p) => (p.load < m.load ? p : m));
    lightest.files.push(f);
    lightest.load += w[f];
  }
  return parts.map((p) => p.files.sort());
}

export function checkPartition(files, parts) {
  const seen = new Map();
  for (const part of parts) for (const f of part) seen.set(f, (seen.get(f) || 0) + 1);
  const problems = [];
  for (const f of files) if (seen.get(f) !== 1) problems.push(`${f} is in ${seen.get(f) || 0} parts`);
  for (const [i, part] of parts.entries()) if (!part.length) problems.push(`part ${i + 1} is empty`);
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, a, b] = process.argv.slice(2);
  const files = testFiles();
  try {
    if (cmd === 'list') {
      const count = Number(b);
      const index = Number(a);
      if (!(count >= 1 && index >= 1 && index <= count)) throw new Error('usage: list <index> <count>');
      console.log(partition(files, count)[index - 1].join('\n'));
    } else if (cmd === 'check') {
      const problems = checkPartition(files, partition(files, Number(a)));
      if (problems.length) throw new Error(problems.join('\n'));
      console.log(`${files.length} test files in ${a} parts, each in exactly one`);
    } else throw new Error('usage: shard.mjs list|check');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
