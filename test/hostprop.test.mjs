import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeTextScanner } from '../src/content.mjs';
import { runGate } from '../src/gate.mjs';
import { mk, candidate, gateOpts, CLEAN } from './helpers.mjs';

const scan = makeTextScanner({});
const dot = (...p) => p.join('.');
const NAME = dot('build-box', 'local');
const hits = (text, file) => scan(text, file).includes('hostname');

test('a property or method on .local in a .mjs file is no machine name', () => {
  for (const l of [`const r = ${dot('c', 'local')}.filter((x) => x);`, `assert.equal(${dot('full', 'local')}, 1);`, `if (${dot('a', 'lan')}) go(${dot('a', 'internal')});`]) assert.equal(hits(l, 'src/a.mjs'), false, l);
});
test('a made-up machine name is refused in a string, a comment, a URL and a Markdown file', () => {
  assert.equal(hits(`const h = "${NAME}";`, 'a.mjs'), true);
  assert.equal(hits(`const h = \`ssh ${NAME}\`;`, 'a.mjs'), true);
  assert.equal(hits(`run(); // ssh ${NAME}`, 'a.mjs'), true);
  assert.equal(hits(` * ssh ${NAME}`, 'a.mjs'), true);
  assert.equal(hits(`/* ${NAME} */ run();`, 'a.mjs'), true);
  assert.equal(hits(`fetch('http://${NAME}:8080/x');`, 'a.mjs'), true);
  assert.equal(hits(`ssh ${NAME}`, 'a.mjs'), true);
  assert.equal(hits(`${dot('c', 'local')}.x; "${NAME}"`, 'a.mjs'), true);
  assert.equal(hits(`see ${NAME}`, 'README.md'), true);
  assert.equal(hits(`${dot('c', 'local')}.filter(x)`, 'notes.md'), true);
  assert.equal(hits(`${dot('c', 'local')}.filter(x)`, 'settings.json'), true);
  assert.equal(hits(`${dot('c', 'local')}.filter(x)`), true);
});
test('the refusal names the file and the line, never the matched text', () => {
  const t = mk('hp-'); fs.cpSync(CLEAN, t, { recursive: true });
  fs.writeFileSync(path.join(t, 'ok.mjs'), `export const n = (c) => ${dot('c', 'local')}.filter(Boolean);\nexport const m = (full) => ${dot('full', 'local')};\n`);
  assert.deepEqual(runGate(candidate([t]), gateOpts()).findings, []);
  fs.writeFileSync(path.join(t, 'bad.mjs'), `export const a = 1;\n// ssh ${NAME}\n`);
  const res = runGate(candidate([t]), gateOpts());
  const f = res.findings.filter((x) => x.rule === 'hostname');
  // one finding for the tree and one for the commit that holds the line
  assert.equal(f.length, 2);
  assert.equal(f[0].file, 'bad.mjs');
  assert.ok(f[1].file.startsWith('history:') && f[1].file.endsWith(':bad.mjs'));
  for (const x of f) assert.equal(x.line, 2);
  assert.ok(!JSON.stringify(res).includes('build-box'));
});
