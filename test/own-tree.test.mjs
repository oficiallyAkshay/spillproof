// This repository stores no planted leak: the fake keys, paths, addresses and words the suite needs are put together
// by test/plants.mjs while the tests run. So a scan of the repository's own tree finds nothing, with no exception.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runGate } from '../src/gate.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, gateOpts, fixturePack } from './helpers.mjs';

// The files of this checkout as they are now: tracked, or new and not ignored.
function ownFiles() {
  const r = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.split('\0').filter((f) => f && fs.existsSync(path.join(ROOT, f)));
}

test('no planted sample is stored: the old sample folders and the hash list are gone', () => {
  for (const p of ['fixtures/leaks', 'fixtures/stranger/leaks', 'fixtures/test-wordlist.hashes', 'fixtures-a2', 'fixtures-j2b', 'fixtures.sha256', 'tools/make-fixtures.mjs']) {
    assert.equal(fs.existsSync(path.join(ROOT, p)), false, p);
  }
});

test('a full scan of the repository\'s own tree gives no finding, and policy.json holds no line waiver', () => {
  const dir = mk('own-');
  for (const f of ownFiles()) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(dir, f)); }
  const res = runGate(dir, gateOpts({ packList: fixturePack }));
  assert.deepEqual(res.findings, []);
  assert.equal(res.pass, true);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(ROOT, 'policy.json'), 'utf8')).lineAllow.entries, []);
});
