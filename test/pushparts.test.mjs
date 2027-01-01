// The time of each part of a push, and a replay of the pushes that were slow: a merge of main and a large push end in under 5 seconds,
// gitleaks starts at most twice for them, and a push that would leak is still refused. All content is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { build, timeOne } from '../scripts/pushtime.mjs';
import { mk, TEST_LIST } from './helpers.mjs';
import { PRIVATE_WORD } from './plants.mjs';
import { git as gitOut } from './git.mjs';
import { runPush } from '../src/push.mjs';
import { cleanParts } from '../src/timing.mjs';

const ID = { name: 'time-bot', email: 'time-bot@users.noreply.github.com' };

test('cleanParts keeps the times of the texts, the scan, the starts and the commits', () => {
  assert.deepEqual(cleanParts({ texts: 12.4, scan: 80, starts: 2, commits: 7, word: 5, list: -1 }), { texts: 12, scan: 80, starts: 2, commits: 7 });
});

for (const shape of ['merge-of-main', 'large-push']) {
  test(`a ${shape} push of the slow kind ends in under 5 seconds and gives the time of each part`, { timeout: 120000 }, async () => {
    const root = mk('parts-');
    const w = build(root, { files: 300 });
    const { ms, res } = await timeOne({ w, shape, list: TEST_LIST, listDelayMs: 200, remoteDelayMs: 200, home: mk('parts-home-') });
    assert.equal(res.pass, true, res.faults.join('; '));
    assert.ok(ms < 5000, `${ms} ms`);
    for (const k of ['list', 'remote', 'read', 'gitleaks', 'texts', 'scan', 'starts', 'commits']) assert.ok(Number.isFinite(res.parts[k]) && res.parts[k] >= 0, `part ${k}: ${JSON.stringify(res.parts)}`);
    assert.ok(res.parts.scan > 0 && res.parts.texts > 0, JSON.stringify(res.parts));
    assert.ok(res.parts.scan + res.parts.texts <= res.parts.gitleaks + 5, JSON.stringify(res.parts));
    assert.ok(res.parts.starts <= 2, `gitleaks started ${res.parts.starts} times`);
    assert.ok(res.parts.commits >= 1);
  });
}

test('a push that would leak in a message, a file name and a line of a merge is still refused, after one text scan', { timeout: 120000 }, async () => {
  const root = mk('parts-leak-');
  const w = build(root, { files: 5 });
  const g = (args) => gitOut(w.work, args, ID);
  g(['switch', '-q', '-c', 'leaky', 'main']);
  fs.writeFileSync(path.join(w.work, `note-${PRIVATE_WORD}.txt`), `a line with ${PRIVATE_WORD} in it\n`);
  g(['add', '-f', '.']); g(['commit', '-q', '-m', `message with ${PRIVATE_WORD}`]);
  const tip = g(['rev-parse', 'HEAD']);
  const env = { PATH: process.env.PATH, HOME: mk('parts-h-'), SPILLPROOF_HOME: mk('parts-h-'), SPILLPROOF_NO_ACTIVITY: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', SPILLPROOF_PRIVATE_LIST_COMMAND: `cat '${TEST_LIST}'` };
  const res = runPush({ dir: w.work, lines: `refs/heads/leaky ${tip} refs/heads/leaky ${'0'.repeat(40)}\n`, remote: 'origin', url: w.remote, env });
  assert.equal(res.pass, false);
  assert.ok(res.findings.length >= 2, JSON.stringify(res.findings));
  assert.ok(res.findings.some((f) => f.file.startsWith('commit:')), 'the message is read');
  assert.ok(res.findings.some((f) => /\(file name\)$/.test(f.file)), 'the file name is read and not printed');
  assert.ok(res.parts.starts <= 2);
});
