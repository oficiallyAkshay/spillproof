// The table of leak kinds (docs/comparison.md): the old Node text scan and gitleaks with rules/public.toml read the same made-up
// leaks. Every address, host, path and email is put together while the test runs. A kind the old scan caught and gitleaks misses
// must be named in LOST with its reason; a stored allowance of the old scan that gitleaks lacks is named there too.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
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
const LOST = ['a line waived by its hash', 'the allowed-users setting', 'the policy placeholder users and ignored host names', 'a generic sk- key shape'];

const gitleaks = (text, file = 'f.txt') => {
  const dir = mk('pub-'); fs.writeFileSync(path.join(dir, file), `${text}\n`);
  const report = path.join(mk('pubr-'), 'r.json');
  const r = spawnSync('gitleaks', ['detect', '--no-git', '--source', dir, '--config', RULES, '--redact', '--no-banner', '--log-level', 'error', '--exit-code', '0', '--report-format', 'json', '--report-path', report], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(fs.readFileSync(report, 'utf8') || '[]').map((e) => e.RuleID);
};

for (const [kind, [bad, good]] of Object.entries(KINDS)) {
  test(`${kind}: gitleaks with the public rules catches its bad lines and passes its clean lines`, () => {
    for (const t of bad) {
      assert.ok(gitleaks(t).includes(kind), `gitleaks misses ${kind}`);
    }
    for (const t of good) {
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

test('a file full of normal public names, example and reserved names, documentation ranges and published test values gives no find', () => {
  const j = (...p) => p.join('');
  const lines = [
    `Visit https://${j('example', '.com')}, https://www.${j('example', '.org')}/docs, http://localhost:3000, http://foo.${j('te', 'st')}, http://bar.${j('inval', 'id')}`,
    'Sites: https://google.com https://github.com https://www.npmjs.com/package/x https://nodejs.org/docs https://docs.github.com',
    `Documentation ranges ${ipOf(192, 0, 2, 10)} ${ipOf(198, 51, 100, 7)} ${ipOf(203, 0, 113, 9)}; DNS ${ipOf(8, 8, 8, 8)} ${ipOf(1, 1, 1, 1)} ${ipOf(9, 9, 9, 9)}; ${ipOf(127, 0, 0, 1)} ${ipOf(0, 0, 0, 0)}`,
    `Version ${dot(10, 2, 3)} and ${dot(1, 2, 3, 4)} and v${dot(18, 19, 0, 1)}; ranges ${ipOf(10, 0, 0, 0)}/8 ${ipOf(172, 16, 0, 0)}/12 ${ipOf(192, 168, 0, 0)}/16`,
    `AWS documentation key ${['AKIA', 'IOSFODNN7', 'EXAMPLE'].join('')}`,
    `Payment test key ${['sk', 'test', '4eC39HqLyjWDarjtT1zdp7dc'].join('_')} test card 4242 4242 4242 4242 zero wallet 0x${'0'.repeat(40)}`,
    'sample id 123e4567-e89b-12d3-a456-426614174000',
    `mail ${['user', 'example.com'].join('@')} ${['noreply', 'github.com'].join('@')}`,
    `paths ${homeOf('you', 'project')} ${["", "home", "runner", "work"].join('/')} ${winHomeOf('Public')}`,
  ];
  assert.deepEqual(gitleaks(lines.join('\n')), []);
});

// A property read in code is not a host; the same words as a host are. A host shape is built while the test runs.
const prop = (...p) => p.join('.');
const HOSTS = (name) => [`const h = "${name}";`, `const h = 'x' + "see ${name} now";`, `fetch("http://${name}/x"); // a`, `// ask ${name}`, `/* ${name} */`, `const u = a@${name};`, `connect(${name}:8080)`, `const h = \`${name}\`;`];
const hit = (t, f) => gitleaks(t, f).some((r) => r === 'hostname' || r === 'hostname-in-code');
test('hostname: property reads of local, lan and internal in a code file pass', () => {
  for (const t of [`const a = ${prop('c', 'local')};`, `x(${prop('view', 'cellsWant', 'local')}, ${prop('o', 'lan')}) + ${prop('p', 'internal')}`, `const s = "it's" + ${prop('c', 'local')} + 'z';`, `const t = \`\${${prop('v', 'x', 'local')}}\`;`, `const f = ".env.local"; const g = 'settings.local.json';`]) {
    for (const file of ['a.mjs', 'b.ts']) assert.equal(hit(t, file), false, `${file}: ${t}`);
  }
});
test('hostname: the same words as a quoted host, a URL, a comment, a mail address or a host with a port are refused in code, and in a config file or text', () => {
  const name = prop('printer', 'local');
  for (const t of HOSTS(name)) assert.equal(hit(t, 'a.mjs'), true, `code: ${t}`);
  assert.equal(hit(`const a = ${prop('c', 'local')}; const h = "${name}";`, 'a.mjs'), true, 'a host after a property on one line');
  for (const f of ['c.json', 'c.toml', 'c.yaml', 'notes.txt', 'README.md']) assert.equal(hit(`host: ${name}\n"${name}"`, f), true, f);
  assert.equal(hit(`# ${name}`, 'a.py'), true, 'python comment');
});

test('hostname: a property read in a vue, svelte or mts file passes', () => {
  for (const file of ['a.vue', 'b.svelte', 'c.mts', 'd.cts', 'e.astro']) assert.equal(hit(`const a = ${prop('c', 'local')};`, file), false, file);
});
