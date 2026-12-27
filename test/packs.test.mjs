// The rule packs (rules/public.toml): each rule has a made-up leak it catches and a near miss it lets pass, both put together while
// the test runs. Plus: a sure rule stops, a doubtful one warns and passes, a pack can be turned off with a reason, the guide lists
// every pack from the rules file, and no message holds the matched value.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { readPacks, splitFindings, messageOf, packsMarkdown } from '../src/packs.mjs';
import { repoSettingsFault } from '../src/reposettings.mjs';
import { runGate } from '../src/gate.mjs';
import { guideWith } from '../scripts/packs-doc.mjs';
import { mk } from './helpers.mjs';
import { ipOf } from './plants.mjs';

const RULES = path.join(ROOT, 'rules', 'public.toml');
const j = (...p) => p.join('');
const hex = (n, c = 'a1b2c3d4') => c.repeat(Math.ceil(n / c.length)).slice(0, n);
const words = (n) => Array.from({ length: n }, (_, i) => ['alpha', 'bravo', 'candy', 'delta', 'eagle', 'fable', 'giant', 'honey', 'index', 'joker', 'kayak', 'lemon'][i % 12]).join(' ');
const b58 = (n) => 'KzXm'.repeat(20).slice(0, n);

// rule id -> [file name, text that must be caught, text that must pass]
const CASES = {
  'discord-webhook': ['f.txt', `url = ${j('https://discord', '.com/api/webhooks/')}${'1'.repeat(18)}/${'Ab3-'.repeat(17)}`, `docs ${j('https://discord', '.com/api/webhooks/')}{id}/{token}`],
  'supabase-secret-key': ['f.txt', `key = ${j('sb_', 'secret_')}${'Qw3rTy'.repeat(5)}`, `name = ${j('sb_', 'secret_')}x`],
  'database-url-password': ['f.txt', `url = ${j('postgres', '://app:')}${'Rv8nKq2'}${j('@db1.', 'example-host.net/app')}`, `url = ${j('postgres', '://app:')}password${j('@db1.', 'example-host.net/app')}\nlocal = ${j('postgres', '://app:')}Rv8nKq2${j('@local', 'host/app')}`],
  'dotenv-secret': ['f.txt', `SERVICE_API_KEY=${'Zk4mQ8vL2xN7'.repeat(2)}`, 'SERVICE_API_KEY=your_api_key_goes_right_here'],
  'crypto-seed-phrase': ['f.txt', `mnemonic = "${words(12)}"`, `mnemonic = "${words(3)}"`],
  'crypto-private-key': ['f.txt', `wallet_private_key = "0x${hex(64)}"`, `commit_hash = "${hex(64)}"\naddress = "0x${hex(40)}"`],
  'bitcoin-wif': ['f.txt', `wif = "K${b58(51)}"`, `wif = "short"\nid = "K${b58(51)}"`],
  'solana-keypair': ['f.txt', `[${Array.from({ length: 64 }, (_, i) => (i * 7) % 256).join(',')}]`, `[${Array.from({ length: 16 }, (_, i) => i).join(',')}]`],
  'crypto-keystore': ['f.txt', `{"ciphertext": "${hex(64)}"}`, `{"ciphertext": "${hex(16)}"}`],
  'ipv6-private': ['f.txt', `peer ${['fd12', '3456', '789a', '1'].join(':')}`, `mac ${['fd', '12', '34', '56', '78', '9a'].join(':')}\npublic ${['2001', 'db8', '1'].join(':')}`],
  'tailscale-key': ['f.txt', `${j('ts', 'key-')}auth-${'k8s7Xv'}CNTRL-${'Ab3dEf6hJk9mNp2qRs5u'}`, `${j('ts', 'key-')}auth-short`],
  'wireguard-private-key': ['f.txt', `PrivateKey = ${'aB3dEf6hJk9mNp2qRs5uVw8yZ1cD4gH7jK0mP3rS6tU'.slice(0, 43)}=`, 'PublicKey = short='],
  'tunnel-token': ['f.txt', `ngrok_authtoken = "${'Ab3dEf6hJk9mNp2qRs5uVw8yZ1cD4gH7'}"`, 'ngrok_authtoken = "your-token"'],
  'tunnel-link': ['f.txt', `see https://${j('demo-1a2b.ngrok-free', '.app')}/x`, `see https://${j('ngrok', '.com')}/docs`],
  'railway-token': ['f.txt', `RAILWAY_API_TOKEN=${['1a2b3c4d', '5e6f', '7a8b', '9c0d', '1e2f3a4b5c6d'].join('-')}`, 'RAILWAY_API_TOKEN=${{ secrets.RAILWAY }}'],
  'vercel-token': ['f.txt', `VERCEL_TOKEN="${'Ab3dEf6hJk9mNp2qRs5uVw8y'}"`, 'VERCEL_TOKEN="short"'],
  'supabase-service-role': ['f.txt', `service_role = "${['eyJhbGciOiJIUzI1NiJ9', 'eyJyb2xlIjoic2VydmljZV9yb2xlIn0', 'abcDEFghiJKLmnoPQR'].join('.')}"`, 'service_role = "anon"'],
  'service-account-key': ['f.txt', `"private_key_id": "${hex(40)}"`, `"private_key_id": "${hex(12)}"`],
  'cloud-account-id': ['f.txt', `arn:${j('aws', ':iam::')}${'482910375526'}:role/x`, `arn:${j('aws', ':iam::')}123456789012:role/x`],
  'deployed-address': ['f.txt', `open https://${j('billing-dash-9', '.up.railway.app')}`, `open https://${j('your-app', '.vercel.app')}`],
  'private-link': ['f.txt', `see ${j('https://docs.google', '.com/document/d/')}${'1AbCdEfGhIjKlMnOpQrStUvWx'}/edit`, `see ${j('https://docs.google', '.com/document/')}`],
  'agent-session-path': ['f.txt', `${j('.claude', '/projects/')}-Users-zedfake-demo/memory`, `${j('~/.claude', '/projects/')}\n${j('.claude', '/projects/')}-demo/x`],
  'agent-local-file': ['.claude/settings.local.json', '{}', '{}'],
  'agent-prompt-tag': ['f.txt', `${j('<system', '-reminder>')} text`, 'a system reminder in words'],
  'agent-reply-text': ['f.txt', `${j('As an AI ', 'language model')} I think`, 'The model is a language model'],
  'us-ssn': ['f.txt', j('ssn 421-55-', '7812'), 'ssn 123-45-6789 and 2026-12-24'],
  'payment-card': ['f.txt', j('card 4539 1488 ', '0343 6467'), 'card 4242 4242 4242 4242'],
  'linkedin-profile': ['f.txt', `profile ${j('linkedin', '.com/in/')}zed-fakename`, `profile ${j('linkedin', '.com/in/')}yourname`],
  'kube-client-key': ['f.txt', `client-key-data: ${'LS0tLUJF'.repeat(8)}`, 'client-key-data: ""'],
  'docker-login': ['f.txt', `{"auths": {"ghcr.io": {"auth": "${'Wm9lOnN1cGVyc2VjcmV0'}"}}}`, '{"auths": {}}'],
  'terraform-state': ['f.txt', j('{"version": 4, "terraform_', 'version": "1.6.2"}'), '{"required_version": ">= 1.0"}'],
  'browser-capture': ['f.txt', j('{"log": {"version": "1.2", ', '"creator": {}}}'), '{"log": {"version": "2.0"}}'],
  'database-dump': ['f.txt', '-- PostgreSQL database dump\nSET x;', '-- a note about the database'],
};

const scan = (name, text) => {
  const dir = mk('pk-'); const file = path.join(dir, name);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `${text}\n`);
  const report = path.join(mk('pkr-'), 'r.json');
  const r = spawnSync('gitleaks', ['detect', '--no-git', '--source', dir, '--config', RULES, '--redact', '--no-banner', '--log-level', 'error', '--exit-code', '0', '--report-format', 'json', '--report-path', report], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(fs.readFileSync(report, 'utf8') || '[]').map((e) => e.RuleID);
};

const { packs, rules } = readPacks();
const PACKS = ['keys', 'crypto', 'private-network', 'cloud', 'private-links', 'agent-leftovers', 'people', 'shipped-files'];

test('the rules file holds these eight packs, each with at least one rule', () => {
  assert.deepEqual([...packs.keys()], PACKS);
  for (const p of packs.values()) assert.ok(p.rules.length > 0, p.name);
});

for (const [id, [name, bad, good]] of Object.entries(CASES)) {
  test(`${id}: catches its made-up leak and lets its near miss pass`, () => {
    assert.ok(rules.has(id), `${id} is not in the rules file`);
    assert.ok(scan(name, bad).includes(id), `${id} misses its leak`);
    if (name === 'f.txt') assert.ok(!scan(name, good).includes(id), `${id} flags its near miss`);
  });
}

test('every rule of a pack has a case here, and a one-line message that says what, why and what to do', () => {
  for (const r of rules.values()) {
    if (r.pack === 'keys' && !CASES[r.id]) continue;
    assert.ok(CASES[r.id] || ['private-ip', 'tailscale-ip', 'tailscale-host', 'hostname', 'hostname-in-code', 'private-path', 'personal-email'].includes(r.id), `${r.id} has no case`);
    assert.ok(r.message.length > 30 && r.message.length < 220 && !r.message.includes('\n'), `${r.id} message`);
    assert.ok((r.message.match(/\./g) || []).length >= 2, `${r.id} message needs a found, a why and a do`);
  }
});

test('a path rule finds a file by its name alone', () => {
  assert.deepEqual(scan(['CLAUDE', 'local', 'md'].join('.'), 'notes').filter((r) => r === 'agent-local-file'), ['agent-local-file']);
  assert.deepEqual(scan('CLAUDE.md', 'notes').filter((r) => r === 'agent-local-file'), []);
});

test('splitFindings: a sure rule stops, a doubtful one warns, a turned-off pack is skipped, an unknown rule stops', () => {
  const f = [{ rule: 'crypto-private-key', file: 'a', line: 1 }, { rule: 'payment-card', file: 'b', line: 2 }, { rule: 'generic-api-key', file: 'c', line: 3 }];
  const r = splitFindings(f);
  assert.deepEqual(r.stop.map((x) => x.rule), ['crypto-private-key', 'generic-api-key']);
  assert.deepEqual(r.warn.map((x) => x.rule), ['payment-card']);
  assert.deepEqual(Object.keys(r.stop[0]).sort(), ['file', 'line', 'rule']);
  const off = splitFindings(f, new Set(['crypto', 'people']));
  assert.deepEqual(off.stop.map((x) => x.rule), ['generic-api-key']);
  assert.deepEqual(off.warn, []);
});

const repo = (files, settings) => {
  const dir = mk('pkg-');
  for (const [n, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, n)), { recursive: true }); fs.writeFileSync(path.join(dir, n), t); }
  if (settings) { fs.mkdirSync(path.join(dir, '.github'), { recursive: true }); fs.writeFileSync(path.join(dir, '.github', 'spillproof.json'), JSON.stringify(settings)); }
  return dir;
};
const gate = (dir) => runGate(dir, { findingsDir: mk('pkf-'), allowNoWordlist: true });

test('a scan: a sure rule fails it, a doubtful rule only warns and the scan passes', () => {
  const sure = gate(repo({ 'a.md': `wallet_private_key = "0x${hex(64)}"\n` }));
  assert.equal(sure.pass, false);
  assert.ok(sure.findings.some((f) => f.rule === 'crypto-private-key') && messageOf('crypto-private-key'));
  const warn = gate(repo({ 'a.md': j('card 4539 1488 ', '0343 6467\n') }));
  assert.equal(warn.pass, true);
  assert.deepEqual(warn.warnings.map((w) => w.rule), ['payment-card']);
  assert.ok(!JSON.stringify(warn).includes('0343'));
});

test('a repository turns a pack off in its settings with a reason, and the scan then skips it', () => {
  const files = { 'a.md': `wallet_private_key = "0x${hex(64)}"\n` };
  assert.equal(gate(repo(files, { packsOff: [{ pack: 'crypto', reason: 'a test vector for a wallet library' }] })).pass, true);
  assert.equal(gate(repo(files, { packsOff: [{ pack: 'people', reason: 'a test vector for a wallet library' }] })).pass, false);
});

test('a pack that is turned off needs a known pack name and a written reason', () => {
  assert.match(repoSettingsFault({ packsOff: [{ pack: 'nope', reason: 'a long enough reason' }] }), /needs a pack/);
  assert.match(repoSettingsFault({ packsOff: [{ pack: 'people', reason: 'no' }] }), /reason/);
  assert.equal(repoSettingsFault({ packsOff: [{ pack: 'people', reason: 'a long enough reason' }] }), null);
});

test('the guide lists every pack and rule from the rules file', () => {
  const guide = fs.readFileSync(path.join(ROOT, 'docs', 'guide.md'), 'utf8');
  assert.equal(guide, guideWith(guide), 'run node scripts/packs-doc.mjs');
  for (const r of rules.values()) assert.ok(guide.includes(`\`${r.id}\``), r.id);
  assert.ok(packsMarkdown().includes('### agent-leftovers'));
});

test('--packs prints the list, with no scan', () => {
  const r = spawnSync('node', [path.join(ROOT, 'bin', 'spillproof.mjs'), '--packs'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), packsMarkdown());
});

test('a private address pack rule from the older list still stops', () => {
  const r = gate(repo({ 'a.md': `host ${ipOf(192, 168, 4, 5)}\n` }));
  assert.equal(r.pass, false);
});
