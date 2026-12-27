// The rule packs. Everything about a pack lives in rules/public.toml, the one source: each [[rules]] entry carries
// tags = ["pack:<name>", "sure"?] and a one-line description (what was found, why it matters, what to do); each pack is described by a
// "# pack <name>: <text>" comment line. A rule tagged "sure" stops a push and fails a scan; any other rule warns and lets it pass.
// A rule with no tags (a gitleaks built-in) counts as a sure rule of the "keys" pack.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './selfcheck.mjs';

const RULES_FILE = path.join(ROOT, 'rules', 'public.toml');

let cache = null;
export function readPacks(file = RULES_FILE) {
  if (cache && file === RULES_FILE) return cache;
  const text = fs.readFileSync(file, 'utf8');
  const packs = new Map(); const rules = new Map();
  for (const m of text.matchAll(/^# pack ([a-z-]+): (.+)$/gm)) packs.set(m[1], { name: m[1], text: m[2].trim(), rules: [] });
  for (const block of text.split(/^\[\[rules\]\]\s*$/m).slice(1)) {
    const id = /^id = "([^"]+)"/m.exec(block)?.[1];
    if (!id) continue;
    const desc = /^description = "([^"]*)"/m.exec(block)?.[1] || '';
    const tags = (/^tags = \[([^\]]*)\]/m.exec(block)?.[1] || '').match(/"[^"]+"/g)?.map((t) => t.slice(1, -1)) || [];
    const pack = tags.find((t) => t.startsWith('pack:'))?.slice(5) || 'keys';
    const sure = tags.includes('sure');
    rules.set(id, { id, pack, sure, message: desc });
    packs.get(pack)?.rules.push({ id, sure, message: desc });
  }
  const out = { packs, rules };
  if (file === RULES_FILE) cache = out;
  return out;
}

export const packNames = () => [...readPacks().packs.keys()];

export const messageOf = (rule) => readPacks().rules.get(rule)?.message || '';

// Sort findings: a sure rule (or any rule not in the file, such as a built-in or a path rule) stops; a doubtful one warns.
// `off` is a set of pack names a repository turned off. A finding keeps only rule, file and line; messageOf gives the rule's line.
export function splitFindings(findings, off = new Set()) {
  const { rules } = readPacks();
  const stop = []; const warn = [];
  for (const f of findings) {
    const r = rules.get(f.rule);
    if (!r) { stop.push(f); continue; }
    if (off.has(r.pack)) continue;
    (r.sure ? stop : warn).push(f);
  }
  return { stop, warn };
}

// The guide's list of packs, made from the rules file: one block between the markers of docs/guide.md.
export const GUIDE_BEGIN = '<!-- packs:begin (made from rules/public.toml by scripts/packs-doc.mjs) -->';
export const GUIDE_END = '<!-- packs:end -->';
export function packsMarkdown(file) {
  const { packs } = readPacks(file);
  const lines = [];
  for (const p of packs.values()) {
    lines.push(`### ${p.name}`, '', p.text, '', '| Rule | Result | What it says |', '|---|---|---|');
    for (const r of p.rules) lines.push(`| \`${r.id}\` | ${r.sure ? 'stops' : 'warns'} | ${r.message.replace(/\|/g, '/')} |`);
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}
