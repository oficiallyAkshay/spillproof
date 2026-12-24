// The text rules of the gate, applied to text about to be published: the added lines of a unified diff, and plain text
// (a commit message, a pull request title or body). Used by `spillproof --diff` and by the session hook.
// Findings carry the rule id, a file label and a line number only, never the matched text.
import { openPrivateList, privateListSource } from './wordlist.mjs';
import { makeTextScanner, loadPatterns } from './content.mjs';

// The private word list, or the reason it cannot be used. A missing, empty or stale list is a finding, never a skipped check.
// `wordlist` names the list directly; else `wordlistSettings` (the builder's settings file) or the environment names it.
export function loadScreen({ wordlist, wordlistSettings, patternFile, classes = {}, env = process.env, noList = false } = {}) {
  const problems = [];
  const opened = noList ? {} : openPrivateList(wordlist ? { file: wordlist } : privateListSource(wordlistSettings, env));
  const list = opened.list || null;
  if (!list && !noList) problems.push({ rule: opened.rule, file: 'wordlist', line: 0, why: opened.why });
  const pat = loadPatterns(patternFile);
  for (const p of pat.problems) problems.push({ rule: p.rule, file: 'pattern-file', line: p.line });
  const scan = makeTextScanner({ lists: list ? [list] : [], patterns: pat.patterns, classes });
  for (const p of scan.problems) problems.push({ rule: p.rule, file: 'settings', line: p.line });
  return { problems, scan };
}

// Plain text: one finding per rule and line.
export function scanText(screen, label, text) {
  const out = [];
  String(text ?? '').split('\n').forEach((l, i) => { for (const rule of screen.scan(l)) out.push({ rule, file: label, line: i + 1 }); });
  return out;
}

// The one reader of a unified diff. Yields { file } for each new file name and { file, line, text } for each added line, at its
// line number in the new file. A hunk header gives the line counts of the hunk, so inside a hunk every line is content: an added
// line that reads "++ x" is never a file header. Headers are read only between hunks.
export function* diffAdded(lines) {
  let file = '-'; let line = 0; let oldLeft = 0; let newLeft = 0;
  for (const l of lines) {
    if (oldLeft > 0 || newLeft > 0) {
      if (l.startsWith('+')) { newLeft--; yield { file, line, text: l.slice(1) }; line++; continue; }
      if (l.startsWith('-')) { oldLeft--; continue; }
      if (l.startsWith(' ')) { oldLeft--; newLeft--; line++; continue; }
      if (l.startsWith('\\')) continue;
    }
    if (l.startsWith('+++ ')) { file = l.slice(4).replace(/^"?b\//, '').replace(/"$/, '').replace(/\t.*$/, ''); yield { file }; continue; }
    const h = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? /.exec(l);
    if (h) { line = Number(h[2]); oldLeft = h[1] === undefined ? 1 : Number(h[1]); newLeft = h[3] === undefined ? 1 : Number(h[3]); }
  }
}

// A unified diff (git diff, git log -p, git format-patch): each added line is checked at its line number in the new file,
// and each new file name is checked as line 0. Removed and context lines are not published by the change, so they pass.
export function scanDiff(screen, diff) {
  const out = [];
  for (const e of diffAdded(String(diff ?? '').split('\n'))) {
    if (e.text === undefined) { if (e.file !== '/dev/null') for (const rule of screen.scan(e.file)) out.push({ rule, file: e.file, line: 0 }); }
    else for (const rule of screen.scan(e.text)) out.push({ rule, file: e.file, line: e.line });
  }
  return out;
}

// `spillproof --diff`: the same result shape as the gate.
export function runDiff(diff, opts = {}) {
  const screen = loadScreen(opts);
  const findings = [...screen.problems.map(({ rule, file, line }) => ({ rule, file, line })), ...scanDiff(screen, diff)];
  return { pass: findings.length === 0, findings, notes: screen.problems.filter((p) => p.why).map((p) => p.why) };
}
