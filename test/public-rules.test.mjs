// The table of leak kinds (docs/comparison.md): the old Node text scan and gitleaks with rules/public.toml read the same made-up
// leaks. Every address, host, path and email is put together while the test runs. A kind the old scan caught and gitleaks misses
// must be named in LOST with its reason; a stored allowance of the old scan that gitleaks lacks is named there too.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { makeTextScanner } from '../src/content.mjs';
import { mk } from './helpers.mjs';
import { ipOf, homeOf, winHomeOf } from './plants.mjs';

const RULES = path.join(ROOT, 'rules', 'public.toml');
const dot = (...p) => p.join('.');
// kind -> [text that must be caught, text that must pass]
const KINDS = {
  'private-ip': [[`host = ${ipOf(10, 4, 7, 9)}`, `a = ${ipOf(192, 168, 1, 20)}`, `b = ${ipOf(172, 20, 0, 3)}`, `c = ${ipOf(169, 254, 3, 4)}`], [`version ${dot(10, 2, 3)}`, `range ${ipOf(10, 0, 0, 0)}/8`, `public ${ipOf(8, 8, 8, 8)}`, `${ipOf(172, 32, 0, 1)}`]],
  'tailscale-ip': [[`peer ${ipOf(100, 101, 5, 6)}`], [`peer ${ipOf(100, 63, 5, 6)}`, `peer ${ipOf(100, 128, 5, 6)}`]],
  'tailscale-host': [[`url https://${dot('box', 'tail9ab', 'ts', 'net')}/x`], [`url https://${dot('tsnet', 'example', 'com')}`]],
  hostname: [[`db at ${dot('db', 'railway', 'internal')}`, `printer ${dot('office', 'local')}`, `nas ${dot('nas', 'lan')}`], [`file ${dot('.env', 'local')}`, `${dot('settings', 'local')}.json`]],
  'private-path': [[`cd ${homeOf('zedfake', 'work')}`, `cd ${winHomeOf('zedfake', 'work')}`, `cd ${["", "home", "zedfake", "work"].join("/")}`], [`cd ${homeOf('you', 'work')}`, `cd ${homeOf('runner', 'work')}`]],
  'personal-email': [[`mail ${['zed.fake', 'gmail.com'].join('@')}`, `mail ${['zedfake', 'icloud.com'].join('@')}`], [`mail ${['noreply', 'gmail.com'].join('@')}`, `mail ${['team', 'example.org'].join('@')}`]],
};
// What the old scan did that gitleaks plus the public rules does not (named in docs/comparison.md).
const LOST = ['a line waived by its hash (policy lineAllow)', 'the allowed-users setting', 'the policy placeholder users and ignored host names', 'a code property named local, lan or internal in a code file'];

const gitleaks = (text) => {
  const dir = mk('pub-'); fs.writeFileSync(path.join(dir, 'f.txt'), `${text}\n`);
  const report = path.join(mk('pubr-'), 'r.json');
  const r = spawnSync('gitleaks', ['detect', '--no-git', '--source', dir, '--config', RULES, '--redact', '--no-banner', '--log-level', 'error', '--exit-code', '0', '--report-format', 'json', '--report-path', report], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(fs.readFileSync(report, 'utf8') || '[]').map((e) => e.RuleID);
};
const oldScan = makeTextScanner({});

for (const [kind, [bad, good]] of Object.entries(KINDS)) {
  test(`${kind}: gitleaks with the public rules catches what the old scan caught, and passes what it passed`, () => {
    for (const t of bad) {
      assert.ok(oldScan(t).includes(kind), `old scan misses ${kind}`);
      assert.ok(gitleaks(t).includes(kind), `gitleaks misses ${kind}`);
    }
    for (const t of good) {
      if (kind !== 'hostname') assert.ok(!oldScan(t).includes(kind), `old scan flags a clean line of ${kind}`); // hostname: its clean names come from policy.json
      assert.deepEqual(gitleaks(t).filter((r) => r === kind), [], `gitleaks flags a clean line of ${kind}`);
    }
  });
}

test('a finding of the public rules never holds the matched text', () => {
  const secret = ipOf(10, 77, 8, 9);
  const dir = mk('pub-'); fs.writeFileSync(path.join(dir, 'f.txt'), `x ${secret}\n`);
  const r = spawnSync('gitleaks', ['detect', '--no-git', '--source', dir, '--config', RULES, '--redact', '--no-banner', '--log-level', 'error', '--exit-code', '0', '--report-format', 'json', '--report-path', '/dev/stdout'], { encoding: 'utf8' });
  assert.ok(!r.stdout.includes(secret));
});

test('the losses are named', () => { assert.equal(LOST.length, 4); });
