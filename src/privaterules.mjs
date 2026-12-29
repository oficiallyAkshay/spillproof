// The private list of the push hook and the text screen: one entry on each line (a word or a pattern, upper and lower case the same),
// read from a command the owner sets (SPILLPROOF_PRIVATE_LIST_COMMAND). It becomes one gitleaks rule held in memory: gitleaks reads it
// from GITLEAKS_CONFIG_TOML, so it is never written to a file and never printed.
import { spawnSync } from 'node:child_process';
import { OID_SRC } from './oid.mjs';
import { readSources, readPrivateList } from './privatesources.mjs';
import { textFindings, gitleaksFault } from './gitleaks.mjs';
import { limitMs, LIST_WAIT_MS } from './env.mjs';

export { readPrivateList };

const PRIVATE_RULE_ID = 'private-word';

// The account that owns a repository, from its GitHub address (ssh, scp-style or https); null for any other address.
export function ownerOf(url) {
  const m = /^(?:git@github\.com:|(?:ssh|https?|git):\/\/(?:[^@/]*@)?github\.com\/)([A-Za-z0-9-]+)\/[^/]+$/.exec(String(url || '').trim());
  return m ? m[1] : null;
}

// The owner of the repository in a folder, from its origin address; null when there is no origin.
export function ownerOfDir(dir) {
  const r = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: dir, encoding: 'utf8' });
  return r.status === 0 ? ownerOf(r.stdout.trim()) : null;
}

// A workflow line that pins a public action by its full commit id: `uses: owner/name@<40 hex>`, with at most a version note after it.
// The action's owner is public (the run fetches it by that name), so a word of the list inside it passes; the same line with anything else on it still fires.
const PIN_LINE = String.raw`^\s*(?:-\s*)?uses:\s*[A-Za-z0-9_.-]+/[A-Za-z0-9_./-]+@${OID_SRC}\s*(?:#\s*v?[0-9][0-9A-Za-z.+-]*)?\s*$`;

// A dependency bot's commit message links the public repository of each tool it bumps. The tool's owner is public (the link opens it), so a word of the list
// inside the address passes on these lines only: a bullet of Release notes, Changelog or Commits, or the one line that names the bumped tools. Nothing else may be on the line.
const REPO_URL = String.raw`https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+(?:/[A-Za-z0-9_./-]*)?`;
const TOOL_LINK = String.raw`\[[A-Za-z0-9_.-]+\]\(${REPO_URL}\)`;
const BOT_LINES = [
  String.raw`^\s*-\s\[(?:Release notes|Changelog|Commits)\]\(${REPO_URL}\)\s*$`,
  String.raw`^\s*Bumps the [A-Za-z0-9_.-]+ group with [0-9]+ updates?: ${TOOL_LINK}(?:(?:, | and )${TOOL_LINK})*\.\s*$`,
  String.raw`^\s*Bumps ${TOOL_LINK} from [0-9A-Za-z.+-]+ to [0-9A-Za-z.+-]+\.\s*$`,
];

// The gitleaks rule text for the entries, to be added after the public rules.
// With an `owner` (the account that owns the pushed repository), a word of the list that sits only inside that account's own handle
// passes: the rule then matches the whole name the word is part of, and the handle on its own is allowed. The same word anywhere else still fires.
function ruleText(lines, owner) {
  const body = lines.map((l) => `(?:${l})`).join('|');
  const pin = `[[rules.allowlists]]\nregexTarget = "line"\nregexes = [${[PIN_LINE, ...BOT_LINES].map((r) => `'''${r}'''`).join(', ')}]\n`;
  if (!owner || !/^[A-Za-z0-9-]+$/.test(owner)) return `\n[[rules]]\nid = "${PRIVATE_RULE_ID}"\ndescription = "an entry of the private list"\nregex = '''(?i)(?:${body})'''\n${pin}`;
  const around = '[A-Za-z0-9_-]*';
  return `\n[[rules]]\nid = "${PRIVATE_RULE_ID}"\ndescription = "an entry of the private list"\nregex = '''(?i)${around}(?:${body})${around}'''\n[[rules.allowlists]]\nregexes = ['''(?i)^${owner}$''']\n${pin}`;
}

// The engine that runs an entry is the Go regex of gitleaks, which refuses what JavaScript accepts (a look-ahead, a back-reference).
// One run over the whole rule; only when it fails is each entry run alone, to name the first one the engine refuses. Faults never print an entry.
const checked = new Set();
function goFault(lines, owner, env) {
  const text = ruleText(lines, owner);
  if (checked.has(text) || gitleaksFault()) return null; // a missing or broken gitleaks is reported by the command that runs it
  const runs = (ls) => !textFindings([['t', '']], env, ruleText(ls, owner)).fault;
  if (runs(lines)) { checked.add(text); return null; }
  if (!runs(['x'])) return null; // the program itself fails: not an entry
  const i = lines.findIndex((l) => !runs([l]));
  return i < 0 ? null : `entry ${i + 1} of the private list is not a pattern the gitleaks engine accepts (Go regular expression): fix the list, then run again`;
}

// The one place the private rule is built, for every command (push, gate, audit, pre-commit, diff, session hook, screen).
// Reads the list from the owner's `command`, the saved `sources` and held `lines`, then builds the rule for the repository's owner
// (given as `owner`, or read from the address `url` or the folder `dir`). -> { toml, lines }, or { fault } (one line, no entry), or null when no list is set.
export function privateToml({ command, sources, lines, owner, url, dir, env = process.env, timeout } = {}) {
  const l = readConfigured({ command, sources, lines }, env, timeout);
  if (!l || l.fault) return l;
  for (const e of l.lines) {
    if (e.includes("'''")) return { fault: 'an entry of the private list cannot be used: fix the list, then run again' };
    try { new RegExp(e, 'i'); } catch { return { fault: 'an entry of the private list is not a valid pattern: fix the list, then run again' }; }
  }
  const who = owner || (url ? ownerOf(url) : null) || (dir ? ownerOfDir(dir) : null);
  const fault = goFault(l.lines, who, env);
  return fault ? { fault } : { toml: ruleText(l.lines, who), lines: l.lines };
}
export { privateToml as buildPrivateRule };

// The private list of the settings: the command, the held lines and the saved sources, joined. -> { lines } or { fault }, or null when nothing is set.
export function readConfigured({ command, sources, lines } = {}, env = process.env, timeout = limitMs('SPILLPROOF_LIST_TIMEOUT_MS', LIST_WAIT_MS)) {
  const list = Array.isArray(sources) ? sources : [];
  const held = Array.isArray(lines) && lines.length ? lines : null;
  if (!command && !list.length && !held) return null;
  const parts = [];
  if (held) parts.push(...held); else if (command) { const c = readSources([{ type: 'command', command }], env, timeout); if (c.fault) return c; parts.push(...c.lines); }
  if (list.length) { const r = readSources(list, env, timeout); if (r.fault) return r; parts.push(...r.lines); }
  return { lines: [...new Set(parts)] };
}
