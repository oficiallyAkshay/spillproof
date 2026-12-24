import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { mk } from './helpers.mjs';

const run = (script, args) => spawnSync(process.execPath, [path.join(ROOT, 'bin', script), ...args], { env: { PATH: process.env.PATH, HOME: mk('home-') }, encoding: 'utf8' });

const target = (script) => (script === 'spillproof.mjs' ? [mk('dir-')] : []);
for (const script of ['spillproof.mjs', 'write-privatelist.mjs', 'build-wordlist.mjs']) {
  test(`${script}: an unknown option exits non-zero and names the option`, () => {
    const r = run(script, [...target(script), '--no-such-option']);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /--no-such-option/);
  });
  test(`${script}: an option that needs a value fails with a message when the value is missing`, () => {
    const opt = { 'spillproof.mjs': '--config', 'write-privatelist.mjs': '--out', 'build-wordlist.mjs': '--out' }[script];
    const r = run(script, [...target(script), opt]);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, new RegExp(opt));
  });
}
test('the --flag=value form is read, not ignored', () => {
  const out = path.join(mk('out-'), 'list.txt');
  const gc = path.join(mk('gc-'), 'config'); fs.writeFileSync(gc, '');
  const r = run('write-privatelist.mjs', [`--out=${out}`, `--gitconfig=${gc}`, '--marker=MADE-UP-MARK']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /count=1/);
});

test('spillproof.mjs: a settings-file key the README does not document stops the gate with exit 2 and names the key', () => {
  for (const key of ['noRealWordlist', 'patternfile']) {
    const cfg = path.join(mk('cfg-'), 'settings.json');
    fs.writeFileSync(cfg, JSON.stringify({ [key]: true }));
    const r = run('spillproof.mjs', [mk('dir-'), '--config', cfg]);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stderr, new RegExp(`\\b${key}\\b`));
  }
});
const fakeGl = (body) => { const f = path.join(mk('fake-'), 'gitleaks'); fs.writeFileSync(f, `#!/bin/sh\n${body}\n`); fs.chmodSync(f, 0o755); return f; };
test('spillproof.mjs: a settings file with only documented keys runs the gate', () => {
  const cfg = path.join(mk('cfg-'), 'settings.json');
  fs.writeFileSync(cfg, JSON.stringify({ allowNoWordlist: true, packageMode: false }));
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), mk('dir-'), '--config', cfg], { env: { PATH: process.env.PATH, HOME: mk('home-'), SPILLPROOF_GITLEAKS: fakeGl('exit 0') }, encoding: 'utf8' });
  assert.notEqual(r.status, 2, r.stderr);
  assert.doesNotMatch(r.stderr, /unknown --config key/);
  assert.match(r.stdout, /word check skipped/);
});

// Usage faults stop with exit 2 and one 'spillproof:' line, never a stack trace and never the exit code of a leak.
for (const [name, write] of [['holds bad JSON', (f) => fs.writeFileSync(f, '{bad')], ['is missing', () => {}]]) {
  test(`spillproof.mjs: a --config file that ${name} stops with exit 2 and one line, no stack trace`, () => {
    const cfg = path.join(mk('cfg-'), 'settings.json'); write(cfg);
    const r = run('spillproof.mjs', [mk('dir-'), '--config', cfg]);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stderr, /^spillproof: could not read the --config file: .+\nusage: .+\n$/);
    assert.doesNotMatch(r.stderr, /\n\s+at /);
  });
}
test('spillproof.mjs: a target that is not a folder stops with exit 2 and one line', () => {
  for (const script of ['spillproof.mjs']) {
    const r = run(script, [path.join(mk('gone-'), 'no-such-folder')]);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stderr, new RegExp(`^${script.replace('.mjs', '')}: no folder at .*no-such-folder$`, 'm'));
    assert.equal(r.stdout, '');
    assert.doesNotMatch(r.stdout + r.stderr, /no-such-candidate/);
  }
});
test('spillproof.mjs: --json with --report stops with exit 2 and names both flags', () => {
  const r = run('spillproof.mjs', [mk('dir-'), '--json', '--report']);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /^spillproof: use --json or --report, not both$/m);
  assert.match(r.stderr, /^usage: /m);
  assert.equal(r.stdout, '');
});
test('spillproof.mjs: a missing word list names how to fix it, and one finding is "1 finding"', () => {
  const r = run('spillproof.mjs', [mk('dir-')]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const fix = r.stdout.split('\n').filter((l) => l.includes('SPILLPROOF_WORDLIST'));
  assert.equal(fix.length, 1, r.stdout);
  assert.match(fix[0], /SPILLPROOF_HOME/); assert.match(fix[0], /--allow-no-wordlist/);
  assert.doesNotMatch(fix[0], /\//, 'the note holds no path');
  assert.match(r.stdout, /^wordlist-missing wordlist:0$/m);
  assert.match(r.stdout, /^FAIL \(1 finding\)$/m);
});
test('spillproof.mjs: two or more findings still read "findings"', () => {
  const cfg = path.join(mk('cfg-'), 'settings.json');
  fs.writeFileSync(cfg, JSON.stringify({ patternFile: path.join(mk('pf-'), 'none.txt') }));
  const r = run('spillproof.mjs', [mk('dir-'), '--config', cfg]);
  assert.match(r.stdout, /^FAIL \(2 findings\)$/m, r.stdout);
});

test('spillproof.mjs: --diff with a missing file prints the fault and one usage line and exits 2', () => {
  const r = run('spillproof.mjs', ['--diff', path.join(mk('dir-'), 'no-such.diff')]);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.equal(r.stderr.trim().split('\n').length, 2, r.stderr);
  assert.match(r.stderr, /usage|no such|no file/i);
  assert.doesNotMatch(r.stderr, /\bat .*\.mjs|ENOENT/);
});

test('spillproof.mjs: --diff on a folder prints the fault and one usage line and exits 2', () => {
  const r = run('spillproof.mjs', ['--diff', mk('dir-')]);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.equal(r.stderr.trim().split('\n').length, 2, r.stderr);
  assert.doesNotMatch(r.stderr, /\bat .*\.mjs|EISDIR/);
});

test('spillproof.mjs: --diff on an unreadable file prints the fault and one usage line and exits 2, not 1', { skip: process.getuid?.() === 0 }, () => {
  const f = path.join(mk('dir-'), 'locked.diff');
  fs.writeFileSync(f, '');
  fs.chmodSync(f, 0);
  const r = run('spillproof.mjs', ['--diff', f]);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.equal(r.stderr.trim().split('\n').length, 2, r.stderr);
  assert.doesNotMatch(r.stderr, /\bat .*\.mjs|EACCES/);
});

test('spillproof.mjs: --diff reads a non-regular file such as a process-substitution pipe', () => {
  const diff = '+++ b/x\n@@ -0,0 +1 @@\n+hi\n';
  const r = spawnSync('bash', ['-c', 'node "$1" --diff <(printf "%s" "$2")', 'x', path.join(ROOT, 'bin', 'spillproof.mjs'), diff], { env: { PATH: process.env.PATH, HOME: mk('home-') }, encoding: 'utf8' });
  assert.doesNotMatch(r.stderr, /no diff file|cannot read|is a folder/);
});

// Every tool: --help and -h print usage and exit 0; a bad option prints usage and exits 2.
for (const script of ['spillproof.mjs', 'write-privatelist.mjs', 'build-wordlist.mjs']) {
  for (const flag of ['--help', '-h']) {
    test(`${script}: ${flag} prints usage on standard output and exits 0`, () => {
      const r = run(script, [flag]);
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /^usage: /);
    });
  }
  test(`${script}: a bad option prints usage and exits 2`, () => {
    const r = run(script, ['--no-such-option']);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /usage: /);
  });
}

const noGl = (extra = {}) => ({ PATH: path.dirname(process.execPath), HOME: mk('home-'), SPILLPROOF_NO_TOOL_FALLBACK: '1', ...extra });
// A finding the own checks make without gitleaks: a secret file name.
const emailRepo = () => { const d = mk('mail-'); fs.writeFileSync(path.join(d, '.env'), 'x\n'); return d; };
const spill = (args, env) => spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), ...args], { env, encoding: 'utf8' });

test('a missing gitleaks alone is a tool fault that names the install fix: exit 2, no finding at file "-"', () => {
  const r = spill([mk('dir-'), '--allow-no-wordlist'], noGl());
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /tool fault: gitleaks is not installed.*Install it/);
  assert.doesNotMatch(r.stdout + r.stderr, /gitleaks-unavailable| -:0/);
});
test('a missing gitleaks does not hide the findings already found: text mode prints them and the fault, exit 1', () => {
  const r = spill([emailRepo(), '--allow-no-wordlist'], noGl());
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /secret-file \.env:0/);
  assert.match(r.stderr, /tool fault: gitleaks is not installed/);
});
test('a missing gitleaks: --json carries the findings and a fault field, --report carries the fault too, exit 1', () => {
  const j = spill([emailRepo(), '--allow-no-wordlist', '--json'], noGl());
  assert.equal(j.status, 1, j.stdout + j.stderr);
  const o = JSON.parse(j.stdout);
  assert.equal(o.pass, false);
  assert.ok(o.findings.some((f) => f.rule === 'secret-file'));
  assert.match(o.fault, /gitleaks is not installed/);
  assert.match(j.stderr, /tool fault:/);
  const rep = spill([emailRepo(), '--allow-no-wordlist', '--report'], noGl());
  assert.equal(rep.status, 1);
  assert.match(JSON.parse(rep.stdout).fault, /gitleaks is not installed/);
});
test('SPILLPROOF_GITLEAKS set to a missing path: the fault names that path and no longer says to set the variable', () => {
  const r = spill([mk('dir-'), '--allow-no-wordlist'], noGl({ SPILLPROOF_GITLEAKS: '/nonexistent/gitleaks' }));
  assert.equal(r.status, 2);
  assert.match(r.stderr, /\/nonexistent\/gitleaks/);
  assert.doesNotMatch(r.stderr, /or set SPILLPROOF_GITLEAKS/);
});
for (const [what, gl] of [['exits nonzero', () => fakeGl('exit 3')]]) {
  test(`a gitleaks that ${what} is a tool fault: exit 2`, () => {
    const g = gl();
    const r = spill([mk('dir-'), '--allow-no-wordlist'], noGl({ SPILLPROOF_GITLEAKS: g }));
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stderr, new RegExp(`tool fault: gitleaks at ${g.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} failed to run \\(.+\\); reinstall it`));
    assert.doesNotMatch(r.stdout + r.stderr, /tree:0/);
  });
}
test('a failing gitleaks keeps the findings the other checks found: exit 1 with the fault on standard error', () => {
  const r = spill([emailRepo(), '--allow-no-wordlist'], noGl({ SPILLPROOF_GITLEAKS: fakeGl('exit 3') }));
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /secret-file \.env:0/);
  assert.match(r.stderr, /tool fault: gitleaks at .* failed to run/);
  assert.doesNotMatch(r.stderr, /gitleaks missing/);
});

// One shared error path: the tool's name, the plain fault, the usage line, exit 2.
for (const [script, name, args] of [['spillproof.mjs', 'spillproof', ['--bogus']], ['build-wordlist.mjs', 'spillproof-wordlist', ['--bogus']], ['write-privatelist.mjs', 'write-privatelist', ['--bogus']]]) {
  test(`${script}: a bad option names the tool and the fault, without Node's second sentence`, () => {
    const r = run(script, args);
    assert.equal(r.status, 2);
    const [first, second, ...rest] = r.stderr.trim().split('\n');
    assert.match(first, new RegExp(`^${name}: Unknown option '--bogus'$`));
    assert.match(second, /^usage: /);
    assert.equal(rest.length, 0);
  });
}
test('spillproof --install-hook on a missing folder says no folder at it; a real folder with no repository says so', () => {
  const missing = path.join(mk('d-'), 'nope');
  const r = run('spillproof.mjs', ['--install-hook', missing]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, new RegExp(`^spillproof: no folder at ${missing}\\nusage: `));
  const g = run('spillproof.mjs', ['--install-hook', mk('plain-')]);
  assert.equal(g.status, 2);
  assert.match(g.stderr, /not a git repository/);
  assert.match(g.stderr, /^usage: /m);
});
test('build-wordlist names the missing folder and the missing settings file', () => {
  const missing = path.join(mk('d-'), 'nope');
  const a = run('build-wordlist.mjs', [missing, '--out', path.join(mk('o-'), 'l')]);
  assert.equal(a.status, 2);
  assert.match(a.stderr, new RegExp(`^spillproof-wordlist: no folder at ${missing}\\nusage: spillproof-wordlist `));
  const b = run('build-wordlist.mjs', ['--config', missing]);
  assert.equal(b.status, 2);
  assert.match(b.stderr, new RegExp(`no settings file at ${missing}`));
});

test('build-wordlist sends a missing or unreadable clones file through the usage error', () => {
  const missing = path.join(mk('d-'), 'nope');
  for (const f of [missing, mk('dir-')]) {
    const r = run('build-wordlist.mjs', ['--out', path.join(mk('o-'), 'l'), '--clones-file', f]);
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, new RegExp(`^spillproof-wordlist: the clones file ${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} cannot be read\\nusage: spillproof-wordlist `));
  }
});

// Every usage fault: the tool's installed name, the fault, the usage line, exit 2.
test('no output path: write-privatelist and spillproof-wordlist name themselves and print usage, exit 2', () => {
  for (const [script, name] of [['write-privatelist.mjs', 'write-privatelist'], ['build-wordlist.mjs', 'spillproof-wordlist']]) {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', script)], { env: { PATH: process.env.PATH }, encoding: 'utf8' });   // no HOME: no default path
    assert.equal(r.status, 2, r.stdout + r.stderr);
    const [first, second, ...rest] = r.stderr.trim().split('\n');
    assert.match(first, new RegExp(`^${name}: no output path: pass --out FILE or set SPILLPROOF_`));
    assert.match(second, new RegExp(`^usage: ${name} `));
    assert.equal(rest.length, 0);
  }
});
test('spillproof with no path prints its name, the fault and one usage line, exit 2', () => {
  const r = run('spillproof.mjs', []);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /^spillproof: no folder given\nusage: spillproof <path>/);
});
test('--diff rejects the options and the path it does not take, with exit 2 and one usage line', () => {
  const diff = path.join(mk('d-'), 'ok.diff'); fs.writeFileSync(diff, '');
  for (const [args, text] of [[['--allow-no-wordlist'], /--diff does not take --allow-no-wordlist/], [['--report'], /--diff does not take --report/], [['--package'], /--diff does not take --package/], [[mk('p-')], /--diff does not take a path/]]) {
    const r = run('spillproof.mjs', ['--diff', diff, ...args]);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stderr, text);
    assert.match(r.stderr, /^usage: /m);
  }
});
test('--diff with no word list does not suggest --allow-no-wordlist, which it ignores', () => {
  const diff = path.join(mk('d-'), 'ok.diff'); fs.writeFileSync(diff, '+++ b/x\n@@ -0,0 +1 @@\n+hi\n');
  const r = run('spillproof.mjs', ['--diff', diff]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /build one with spillproof-wordlist/);
  assert.doesNotMatch(r.stdout, /allow-no-wordlist/);
});

test('gitleaks stderr reaches the tool fault line (first line, trimmed)', () => {
  const r = spill([mk('dir-'), '--allow-no-wordlist'], noGl({ SPILLPROOF_GITLEAKS: fakeGl('echo boom >&2; exit 3') }));
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /tool fault: .*exit status 3: boom/);
});
test('a mode-644 gitleaks on PATH is named as not executable, not "not installed"', () => {
  const d = mk('pathgl-'); const f = path.join(d, 'gitleaks'); fs.writeFileSync(f, '#!/bin/sh\nexit 0\n'); fs.chmodSync(f, 0o644);
  const r = spill([mk('dir-'), '--allow-no-wordlist'], noGl({ PATH: `${d}${path.delimiter}${path.dirname(process.execPath)}` }));
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /found at .*gitleaks but not executable: chmod \+x/);
  assert.doesNotMatch(r.stderr, /not installed/);
});
test('a mode-644 SPILLPROOF_GITLEAKS is named as not executable with the chmod advice, not "reinstall"', () => {
  const f = fakeGl('exit 0'); fs.chmodSync(f, 0o644);
  const r = spill([mk('dir-'), '--allow-no-wordlist'], noGl({ SPILLPROOF_GITLEAKS: f }));
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /not executable: chmod \+x/);
  assert.doesNotMatch(r.stderr, /reinstall/);
});
test('a SPILLPROOF_GITLEAKS that names a folder is named as a folder, not "reinstall"', () => {
  const r = spill([mk('dir-'), '--allow-no-wordlist'], noGl({ SPILLPROOF_GITLEAKS: mk('glfolder-') }));
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /SPILLPROOF_GITLEAKS names a folder, not gitleaks: point it at the gitleaks program/);
  assert.doesNotMatch(r.stderr, /reinstall/);
});
test('--selfcheck with a failing gitleaks exits 2 with a selfcheck tool fault line', () => {
  const r = spill(['--selfcheck'], { PATH: process.env.PATH, HOME: mk('home-'), SPILLPROOF_GITLEAKS: fakeGl('exit 3') });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stdout, /selfcheck: tool fault: gitleaks at/);
  assert.doesNotMatch(r.stdout, /planted-leak tool fault/);
});

test('build-wordlist sends every unreadable input path through the usage error', () => {
  const dir = mk('in-');
  const reg = path.join(dir, 'file');
  fs.writeFileSync(reg, 'x\n');
  const locked = path.join(dir, 'locked');
  fs.writeFileSync(locked, 'x\n');
  fs.chmodSync(locked, 0o000);
  const out = ['--out', path.join(mk('o-'), 'l')];
  const plain = mk('plain-');
  const cases = [
    [['--dict', path.join(dir, 'nofile')], 'the dictionary .* cannot be read'],
    [['--extra-file', path.join(dir, 'nofile')], 'the extra file .* cannot be read'],
    [['--repos-root', path.join(dir, 'nodir')], 'the repos root .* cannot be read'],
    [['--clones-file', `${reg}/x`], 'the clones file .* cannot be read'],
    ...(process.getuid && process.getuid() === 0 ? [] : [[['--clones-file', locked], 'the clones file .* cannot be read']]),
    [['--clone', path.join(dir, 'nodir')], 'no folder at'],
    [['--clone', plain], 'the listed clone .* is not a git repository'],
    [[path.join(dir, 'nodir')], 'no folder at'],
  ];
  for (const [args, what] of cases) {
    const r = run('build-wordlist.mjs', [...out, ...args]);
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, new RegExp(`${what}[^\\n]*\\nusage: spillproof-wordlist `));
    assert.equal(fs.existsSync(out[1]), false);
  }
});

test('write-privatelist: an unreadable named source is a usage fault with exit 2', () => {
  const out = path.join(mk('out-'), 'list.txt');
  for (const flag of ['--memory-dir', '--contacts-file', '--gitconfig']) {
    const r = run('write-privatelist.mjs', [`--out=${out}`, flag, '/nonexistent/made-up']);
    assert.equal(r.status, 2, `${flag}: ${r.stderr}`);
    assert.match(r.stderr, new RegExp(`^write-privatelist: ${flag} /nonexistent/made-up cannot be read\\nusage:`));
    assert.doesNotMatch(r.stderr, /failed: E/);
  }
});

test('spillproof.mjs: a run with only a tool fault prints the fault and no FAIL line', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), mk('dir-'), '--allow-no-wordlist'], { env: { PATH: path.dirname(process.execPath), HOME: mk('home-'), SPILLPROOF_NO_TOOL_FALLBACK: '1' }, encoding: 'utf8' });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /tool fault: gitleaks/);
  assert.doesNotMatch(r.stdout, /FAIL|PASS/);
});
