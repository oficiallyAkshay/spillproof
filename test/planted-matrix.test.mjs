// Every kind of leak in every way git can carry it. Each cell plants a made-up value (put together while the test runs), requires the
// refusal to name the planted kind at the place of that way, and requires the same push with a plain value to pass.
// The look-alikes of each kind pass. And each reader, turned off in a copy of the source, makes a cell fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from '../src/selfcheck.mjs';
import { KINDS, WAYS, GROUPS, PUSH_WAYS, KIND_NAMES, cells, pushWith, pushWithOpts, pushMany, canCarry, commitCell } from './matrix.mjs';

test('the four groups hold every way once, and every way has a builder and a place', () => {
  const grouped = GROUPS.flat();
  assert.deepEqual([...grouped].sort(), [...PUSH_WAYS].sort());
  assert.equal(new Set(grouped).size, grouped.length);
  for (const way of PUSH_WAYS) assert.ok(WAYS[way].place instanceof RegExp && typeof WAYS[way].build === 'function');
  assert.equal(PUSH_WAYS.length, 23);
});

test('look-alikes pass: example keys, reserved addresses, 555 numbers, long numbers in drawings and test dummies', () => {
  const carriers = ['new-line', 'commit-message', 'symlink-target', 'picture-metadata', 'archive-zip'];
  const failed = [];
  const text = KIND_NAMES.filter((k) => !KINDS[k].file);
  // one push for each way holds every text look-alike, one on each line; a push that is not clean is read again value by value
  const merged = Object.assign({}, ...text.map((k) => KINDS[k].opts || {}));
  const all = text.flatMap((k) => KINDS[k].lookalikes.filter((v) => typeof v === 'string').map((v) => [k, v]));
  for (const way of carriers.filter((w) => !['symlink-target', 'picture-metadata'].includes(w))) {
    const res = pushWithOpts(way, all.map(([, v]) => v).join('\n'), merged);
    if (!res || (res.pass && !res.findings.length && !(res.warnings || []).length)) continue;
    for (const [kind, value] of all) {
      const one = pushWith(way, kind, value);
      if (one && (!one.pass || one.findings.length || (one.warnings || []).length)) failed.push(`${way}/${kind}: ${[...one.findings, ...(one.warnings || [])].map((f) => f.rule).join(' ')} for ${JSON.stringify(value).length} chars`);
    }
    if (!failed.length) failed.push(`${way}: the look-alikes together were refused: ${[...res.findings, ...(res.warnings || [])].map((f) => f.rule).join(' ')}`);
  }
  // a link target and a picture field are short: one link and one picture for each value, all in one push; a push that is not clean
  // is read again value by value
  for (const way of ['symlink-target', 'picture-metadata']) {
    const fit = all.filter(([, v]) => canCarry(way, v));
    const res = pushMany(way, fit.map(([, v]) => v), merged);
    if (res.pass && !res.findings.length && !(res.warnings || []).length) continue;
    failed.push(`${way}: the look-alikes together were refused: ${[...res.findings, ...(res.warnings || [])].map((f) => f.rule).join(' ')}`);
    for (const [kind, value] of fit) {
      const one = pushWith(way, kind, value);
      if (!one.pass || one.findings.length || (one.warnings || []).length) failed.push(`${way}/${kind}: ${[...one.findings, ...(one.warnings || [])].map((f) => f.rule).join(' ')}`);
    }
  }
  // a look-alike of a file kind is a file with another name or other content
  for (const kind of KIND_NAMES.filter((k) => KINDS[k].file)) for (const value of KINDS[kind].lookalikes) for (const way of ['new-file', 'archive-zip']) {
    const res = pushWith(way, kind, value);
    if (res && (!res.pass || res.findings.length || (res.warnings || []).length)) failed.push(`${way}/${kind}: ${[...res.findings, ...(res.warnings || [])].map((f) => f.rule).join(' ')}`);
  }
  assert.deepEqual(failed, []);
  assert.ok(KIND_NAMES.filter((k) => KINDS[k].lookalikes.length).length >= 12);
  assert.ok(KIND_NAMES.filter((k) => !KINDS[k].lookalikes.length).every((k) => KINDS[k].file), 'only a whole-file kind may have no look-alike');
});

// ---- a reader turned off in a copy of the source ----
const copyOfSource = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-mut-'));
  for (const f of ['src', 'rules']) fs.cpSync(path.join(ROOT, f), path.join(dir, f), { recursive: true });
  for (const f of ['package.json', 'policy.json']) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  return dir;
};
const L = (s) => s; // the replaced lines, as the source holds them
const MUTATIONS = [
  { reader: 'file names', from: "scanName(`history:${label}:${file}`, file); nameTexts.push([`history:${label}:${file}`, file, true]);", to: '', ways: ['file-name', 'renamed-file'], kinds: ['private-word', 'phone'] },
  { reader: 'added lines', from: 'if (e.text === undefined || !isNew(e.file, e.text)) continue;', to: 'continue;', ways: ['new-line', 'changed-line', 'symlink-target', 'submodule-address', 'renamed-file-edited', 'conflict-resolution'], kinds: ['private-word', 'phone'] },
  { reader: 'commit messages', from: "...(commits || []).map(({ sha, body }) => [`commit:${sha.slice(0, 8)}`, body]), ", to: '', ways: ['commit-message'], kinds: ['private-word'] },
  { reader: 'commit message lines', from: "for (const { sha, body } of commits || []) body.split('\\n').forEach((l, i) => scanLine(`commit:${sha.slice(0, 8)}`, i + 1, l));", to: '', ways: ['commit-message'], kinds: ['phone'] },
  { reader: 'branch and tag names', from: '...tips.map((t) => [`branch:${t.rref}`, t.rref]), ', to: '', ways: ['branch-name', 'tag-name'], kinds: ['private-word'] },
  { reader: 'tag messages', from: '...tagObjs.filter((t) => !t.unreadable).map((t) => [`tag:${t.oid.slice(0, 8)}`, t.message]), ', to: '', ways: ['tag-message'], kinds: ['private-word'] },
  { reader: 'author and committer', from: ', ...people];', to: '];', ways: ['author-name', 'committer-email'], kinds: ['private-word'] },
  { reader: 'author and committer lines', from: "for (const [label, text] of people) text.split('\\n').forEach((l, i) => scanLine(label, i + 1, l));", to: '', ways: ['author-email', 'committer-name'], kinds: ['phone', 'email'] },
  { reader: 'a merge itself', from: 'if (parents.get(sha) > 1) for (const [file, text] of texts) nameTexts.push([`history:${label}:${file}`, text]);', to: '', ways: ['merge-added-line'], kinds: ['private-word'] },
  { reader: 'picture metadata', from: 'for (const m of metadataTexts(buf)) { lines(id, m); packedTexts.push([id, m]); }', to: '', ways: ['picture-metadata'], kinds: ['private-word', 'phone'] },
  { reader: 'archives', from: 'const arc = readArchive(buf, depth);', to: 'const arc = { files: [] };', ways: ['archive-zip', 'archive-tar-gz', 'archive-name'], kinds: ['private-word', 'database-file'] },
  { reader: 'commits that a later commit undoes', from: 'else for (const sha of shas) {', to: 'else for (const sha of shas.slice(0, 1)) {', ways: ['added-then-removed'], kinds: ['phone'] },
];

for (const m of MUTATIONS) {
  test(`with the reader of ${m.reader} turned off, the table has a missed cell`, async () => {
    const dir = copyOfSource();
    try {
      const file = path.join(dir, 'src', 'push.mjs'); const text = fs.readFileSync(file, 'utf8');
      assert.ok(text.includes(m.from), `the line to turn off is in the source: when a change rewrites it, copy its new text into the \`from\` of the entry for "${m.reader}" in test/planted-matrix.test.mjs`);
      fs.writeFileSync(file, text.replace(m.from, m.to));
      const { runPush } = await import(pathToFileURL(file).href);
      const missed = [];
      for (const way of m.ways) for (const [kind, r] of Object.entries(cells(way, m.kinds, { runPush }))) if (r.state === 'missed') missed.push(`${way}/${kind}`);
      assert.ok(missed.length >= 1, `nothing failed with ${m.reader} off`);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
}
void L;

// ---- a reader of the commit check turned off in a copy of the source ----
const COMMIT_MUTATIONS = [
  { reader: 'class remarks', from: 'const own = priv ? [] : classFindings(texts, opts);', to: 'const own = [];', way: 'new-line', kinds: ['ticket-id', 'owner-remark'] },
  { reader: 'keys of gitleaks', from: "const r = textFindings(texts, env, extraToml, priv ? 'keys' : undefined);", to: 'const r = { findings: [] };', way: 'new-line', kinds: ['aws-key', 'token'] },
  { reader: 'the private list', from: 'if (l.fault) say.push(\'warning: the private list could not be read in time: the push check will still read it\'); else extraToml = l.toml;', to: 'extraToml = undefined; void l;', way: 'new-line', kinds: ['private-word'] },
  { reader: 'staged lines', from: 'if (e.text !== undefined) by.get(e.file).push([e.text, e.line]);', to: '', way: 'new-file', kinds: ['private-word', 'phone'] },
  { reader: 'the commit message', from: "return judge({ dir, texts: [['commit-message', text]], opts, env });", to: 'return { code: 0, lines: [], findings: [] };', way: 'commit-message', kinds: ['private-word', 'phone'] },
  { reader: 'lines a merge brings itself', from: 'rows.filter(([t]) => theirs.has(t))', to: '[]', way: 'merge-added-line', kinds: ['private-word'] },
];
for (const m of COMMIT_MUTATIONS) {
  test(`with the reader of ${m.reader} turned off in the commit check, the table has a missed cell`, async () => {
    const dir = copyOfSource();
    try {
      const file = path.join(dir, 'src', 'precommit.mjs'); const text = fs.readFileSync(file, 'utf8');
      assert.ok(text.includes(m.from), `the line to turn off is in the source: when a change rewrites it, copy its new text into the \`from\` of the entry for "${m.reader}" in test/planted-matrix.test.mjs`);
      fs.writeFileSync(file, text.replace(m.from, m.to));
      const mod = await import(pathToFileURL(file).href);
      const missed = m.kinds.filter((kind) => commitCell(m.way, kind, { pre: mod.runPreCommit, msg: mod.runCommitMsg }).state === 'missed');
      assert.ok(missed.length >= 1, `nothing failed with ${m.reader} off`);
      // and with it on, the same cells are caught
      for (const kind of m.kinds) assert.equal(commitCell(m.way, kind).state, 'caught', `${m.way}/${kind} with the reader on`);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
}

test('every pinned line to turn off is in the source, so a rewritten line fails here at once and names the reader', () => {
  const text = fs.readFileSync(path.join(ROOT, 'src', 'push.mjs'), 'utf8');
  const gone = MUTATIONS.filter((m) => !text.includes(m.from)).map((m) => m.reader);
  assert.deepEqual(gone, []);
});
