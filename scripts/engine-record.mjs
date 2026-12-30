// Made-up activity records for the checks of the engine's answers: one record for each state a sample of the contract shows.
// Every id, repository and rule here is synthetic.
import fs from 'node:fs';
import path from 'node:path';

const H = 3600000;
const D = 24 * H;
export const RECORD_STATES = ['no-record', 'empty', 'thin', 'all-clear', 'leak-open', 'unreadable-repo', 'old', 'full'];

const id = (n) => String(n).padStart(32, '0');
// line(now, ago, repository, step, result, finds) -> one record line; finds: [[n, rule, state]]
export const line = (now, ago, repository, step, result, finds = [], ms = 120) => JSON.stringify({
  v: 1, at: new Date(now - ago).toISOString(), machine: 'sample-host', repository, public: null, step, agent: null, result, ms,
  finds: finds.map(([n, rule, state]) => ({ id: id(n), rule, state, fixedBy: state === 'fixed' ? 'person' : null })),
});

const LINES = {
  thin: (n) => [line(n, H, 'acme/sample-lib', 'push', 'passed')],
  'all-clear': (n) => [line(n, 3 * D, 'acme/sample-lib', 'push', 'passed'), line(n, 2 * D, 'acme/sample-api', 'commit', 'passed'), line(n, H, 'acme/sample-lib', 'audit', 'passed')],
  'leak-open': (n) => [line(n, 2 * H, 'acme/sample-api', 'push', 'refused', [[1, 'private-word', 'new']])],
  'unreadable-repo': (n) => [line(n, H, 'acme/sample-site', 'push', 'failed')],
  old: (n) => [line(n, 30 * D, 'acme/sample-lib', 'push', 'passed')],
  full: (n) => [
    line(n, 6 * D, 'acme/sample-lib', 'push', 'passed'),
    line(n, 5 * D, 'acme/sample-api', 'push', 'refused', [[1, 'aws-access-key', 'new'], [2, 'dotenv-secret', 'new']]),
    'not a json line',
    line(n, 4 * D, 'acme/sample-api', 'push', 'refused', [[1, 'aws-access-key', 'open'], [2, 'dotenv-secret', 'open']]),
    JSON.stringify({ v: 2, at: 'later' }),
    line(n, 3 * D, 'acme/sample-api', 'audit', 'passed', [[2, 'dotenv-secret', 'fixed']]),
    line(n, 2 * D, 'acme/sample-site', 'push', 'failed'),
    line(n, D, 'acme/sample-kit', 'commit', 'refused', [[3, 'private-word', 'new']]),
  ],
};

// Writes the record of one state into a home folder.
export function writeState(home, state, now = Date.now()) {
  fs.mkdirSync(home, { recursive: true });
  const f = path.join(home, 'activity.jsonl');
  if (state === 'no-record') return;
  fs.writeFileSync(f, state === 'empty' ? '' : `${LINES[state](now).join('\n')}\n`);
}

// A record of `days` days with `perDay` checks a day over `repos` repositories; one find in each tenth line, fixed in the next.
export function writeBig(home, days, perDay, repos, now = Date.now()) {
  fs.mkdirSync(home, { recursive: true });
  const out = [];
  let n = 0;
  for (let d = days; d > 0; d--) {
    for (let i = 0; i < perDay; i++) {
      const ago = d * D - (i * D) / perDay;
      n += 1;
      const f = n % 10 === 0 ? [[n, 'aws-access-key', 'new']] : n % 10 === 1 ? [[n - 1, 'aws-access-key', 'fixed']] : [];
      const r = f.length ? 'acme/sample-find' : `acme/sample-${(n % repos).toString(36)}`;
      out.push(line(now, ago, r, 'push', f.length && f[0][2] === 'new' ? 'refused' : 'passed', f));
    }
  }
  fs.writeFileSync(path.join(home, 'activity.jsonl'), `${out.join('\n')}\n`);
  return out.length;
}

// node scripts/engine-record.mjs <home folder> [state]: seeds a record for the checks that run the real command (default state: full).
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const [home, state = 'full'] = process.argv.slice(2);
  if (!home || !RECORD_STATES.includes(state)) { console.error('usage: node scripts/engine-record.mjs <home folder> [' + RECORD_STATES.join('|') + ']'); process.exit(2); }
  writeState(home, state);
  console.log('seeded ' + state + ' in ' + home);
}
