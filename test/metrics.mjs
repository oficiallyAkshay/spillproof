// Shared by the two tests of the anonymous numbers: a home folder with a saved yes and a made-up record, and a stand-in for the
// network that keeps what would have been sent. No test of this file or of the tests that use it opens a connection.
import fs from 'node:fs';
import path from 'node:path';
import { setMetrics } from '../src/metrics.mjs';
import { mk } from './helpers.mjs';

export const NOW = Date.parse('2026-03-10T15:42:07Z');
export const REPOS = ['acme-co/secret-plans', 'acme-co/other-thing'];
export const PROPS = { installed: {}, daily: {}, fault: { class: 'remote', place: 'push:remote' } };

const line = (repository, at, finds) => JSON.stringify({ v: 1, at: new Date(at).toISOString(), machine: 'build-box', repository, public: null, step: 'push', agent: null, result: finds.length ? 'refused' : 'passed', ms: 5, finds });

export function home({ on = true, since = NOW - 3600000 } = {}) {
  const dir = mk('metrics-');
  const env = { SPILLPROOF_HOME: dir, HOME: dir };
  if (on !== null) setMetrics(on, { env, now: since });
  fs.writeFileSync(path.join(dir, 'activity.jsonl'), `${[
    line(REPOS[0], NOW - 86400000, [{ id: 'a', rule: 'private-word', state: 'new', fixedBy: null }]),
    line(REPOS[0], NOW - 1000, [{ id: 'a', rule: 'private-word', state: 'fixed', fixedBy: 'person' }, { id: 'b', rule: 'private-ip', state: 'new', fixedBy: null }]),
    line(REPOS[1], NOW - 500, []),
  ].join('\n')}\n`);
  return env;
}

export function recorder() {
  const sent = [];
  return { sent, fetchImpl: async (url, init) => { sent.push({ url, init, body: JSON.parse(init.body) }); } };
}
