// The private list of the push hook and the text screen: one entry on each line (a word or a pattern, upper and lower case the same),
// read from a command the owner sets (SPILLPROOF_PRIVATE_LIST_COMMAND). It becomes one gitleaks rule held in memory: gitleaks reads it
// from GITLEAKS_CONFIG_TOML, so it is never written to a file and never printed.
import { spawnSync } from 'node:child_process';
import { OID_SRC } from './oid.mjs';
import { readSources } from './privatesources.mjs';
import { limitMs, LIST_WAIT_MS } from './env.mjs';

const PRIVATE_RULE_ID = 'private-word';

// { lines } or { fault }. The command answers with the list on standard output; no answer, a failed command or an empty list is a fault.
export function readPrivateList(command, env = process.env, timeout = limitMs('SPILLPROOF_LIST_TIMEOUT_MS', LIST_WAIT_MS)) {
  if (!command || typeof command !== 'string') return { fault: 'no command is set that gives the private list: set SPILLPROOF_PRIVATE_LIST_COMMAND' };
  const r = spawnSync('/bin/sh', ['-c', command], { env, encoding: 'utf8', timeout, maxBuffer: 1 << 24, stdio: ['ignore', 'pipe', 'ignore'] });
  if (r.error || r.status !== 0) return { fault: 'the command that gives the private list did not answer: fix it, then run again' };
  const lines = r.stdout.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  if (!lines.length) return { fault: 'the command that gives the private list answered with no entry: fix it, then run again' };
  for (const l of lines) {
    if (l.includes("'''")) return { fault: 'an entry of the private list cannot be used: fix the list, then run again' };
    try { new RegExp(l, 'i'); } catch { return { fault: 'an entry of the private list is not a valid pattern: fix the list, then run again' }; }
  }
  return { lines };
}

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
export function privateToml(lines, owner = null) {
  const body = lines.map((l) => `(?:${l})`).join('|');
  const pin = `[[rules.allowlists]]\nregexTarget = "line"\nregexes = [${[PIN_LINE, ...BOT_LINES].map((r) => `'''${r}'''`).join(', ')}]\n`;
  if (!owner || !/^[A-Za-z0-9-]+$/.test(owner)) return `\n[[rules]]\nid = "${PRIVATE_RULE_ID}"\ndescription = "an entry of the private list"\nregex = '''(?i)(?:${body})'''\n${pin}`;
  const around = '[A-Za-z0-9_-]*';
  return `\n[[rules]]\nid = "${PRIVATE_RULE_ID}"\ndescription = "an entry of the private list"\nregex = '''(?i)${around}(?:${body})${around}'''\n[[rules.allowlists]]\nregexes = ['''(?i)^${owner}$''']\n${pin}`;
}

// The one small interface every private source answers: read({ ...settings }, env, timeout) -> { lines } or { fault }.
// Only the command source is built here; another source is its own change and adds one entry.
const PRIVATE_SOURCES = { command: (cfg, env, timeout) => readPrivateList(cfg.command, env, timeout) };
export const readPrivate = (cfg, env, timeout) => (PRIVATE_SOURCES[cfg?.type || 'command'] || (() => ({ fault: 'the private list source is not known' })))(cfg, env, timeout);

// The private list of the settings: the command and the saved sources, joined. -> { lines } or { fault }, or null when nothing is set.
export function readConfigured({ command, sources, lines } = {}, env = process.env, timeout = limitMs('SPILLPROOF_LIST_TIMEOUT_MS', LIST_WAIT_MS)) {
  const list = Array.isArray(sources) ? sources : [];
  const held = Array.isArray(lines) && lines.length ? lines : null;
  if (!command && !list.length && !held) return null;
  const parts = [];
  if (held) parts.push(...held); else if (command) { const c = readPrivateList(command, env, timeout); if (c.fault) return c; parts.push(...c.lines); }
  if (list.length) { const r = readSources(list, env, timeout); if (r.fault) return r; parts.push(...r.lines); }
  return { lines: [...new Set(parts)] };
}
