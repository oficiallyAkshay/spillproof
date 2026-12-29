// A gitleaks pass leaves no report file behind: the report is read and removed, so no author name or address stays on disk.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runGitleaks } from '../src/gitleaks.mjs';
import { candidate, mk, CLEAN, leakDir } from './helpers.mjs';

test('a leak is found and no report file stays in the findings folder', () => {
  const dir = candidate([CLEAN, path.join(leakDir('01-aws-key'), 'tree')]);
  const findingsDir = mk('find-');
  const res = runGitleaks({ dir, isGit: true, findingsDir, runId: 'run1' });
  assert.ok(!res.fault, res.fault);
  assert.ok(res.findings.length > 0, 'the planted leak is found');
  assert.deepEqual(fs.readdirSync(findingsDir), []);
});

test('a release archive is read in memory: the private address inside is found and no program unpacks it', async () => {
  const { checkAsset } = await import('../src/asset.mjs');
  const { zipOf, tarOf } = await import('./matrix.mjs');
  const zlib = await import('node:zlib');
  const addr = ['192', '168', '4', '9'].join('.');
  const body = `host = ${addr}\n`;
  for (const [name, buf] of [['a.zip', zipOf([['d/x.txt', body]])], ['a.tar', tarOf([['d/x.txt', body]])], ['a.tgz', zlib.gzipSync(tarOf([['d/x.txt', body]]))]]) {
    const r = checkAsset(`asset:${name}`, name, buf, { ...process.env, PATH: process.env.PATH }, undefined);
    assert.ok(r.findings.some((f) => f.file === `asset:${name}!d/x.txt`), `${name}: ${JSON.stringify(r)}`);
    assert.deepEqual(r.unreadable, [], name);
  }
});
