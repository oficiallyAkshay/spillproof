// Fails when a test was skipped, unless the workflow names that skip and its reason:
//   node scripts/no-skips.mjs <skip log> [--allow "<part of the test name> | <reason>"]...
// The skip log is written by scripts/skip-log.mjs. A missing log fails too: no log is not "no skips".
import fs from 'node:fs';

export function check(logText, allows) {
  const bad = [];
  for (const name of logText.split('\n').filter(Boolean)) {
    if (!allows.some((a) => name.includes(a.part))) bad.push(name);
  }
  return bad;
}
export function parseAllows(args) {
  return args.map((a) => {
    const [part, ...rest] = a.split('|').map((s) => s.trim());
    if (!part || !rest.join('|')) throw new Error(`--allow needs "<test name part> | <reason>", got: ${a}`);
    return { part, reason: rest.join('|') };
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [file, ...rest] = process.argv.slice(2);
  const allowArgs = [];
  for (let i = 0; i < rest.length; i += 2) {
    if (rest[i] !== '--allow' || rest[i + 1] === undefined) { console.error('usage: no-skips.mjs <skip log> [--allow "<name part> | <reason>"]...'); process.exit(2); }
    allowArgs.push(rest[i + 1]);
  }
  let allows; let text;
  try { allows = parseAllows(allowArgs); text = fs.readFileSync(file, 'utf8'); } catch (e) { console.error(`no-skips: ${e.message}`); process.exit(2); }
  const bad = check(text, allows);
  if (bad.length) { console.error(`no-skips: ${bad.length} test(s) skipped with no named reason:`); for (const n of bad) console.error(`  - ${n}`); process.exit(1); }
  console.error(`no-skips: no skipped test without a named reason (${allows.length} named)`);
}
