// Four classes of private text the word list cannot hold in words: an owner's remark, an internal ticket id, a board title
// and the name of a private repository. The owner's own values (team keys, the title list, the repository names) come from the
// settings file outside the repository. Returns rule ids only, never the matched text.
import { loadWordlist, hashToken, normalizeText } from './wordlist.mjs';

const DATE = '\\d{4}-\\d{2}-\\d{2}';
// A remark: "(owner, <date>)" in any text, or "(<name>, <date>)" followed by a colon and a quote. The same shape in a bare
// "owner, <date>:" form with a quote after it counts too.
const OWNER_DATED = new RegExp(`\\(\\s*(?:the\\s+)?owner\\s*,\\s*${DATE}\\s*\\)`, 'i');
const NAME_DATED_QUOTE = new RegExp(`\\(\\s*[A-Za-z][A-Za-z .'-]{0,30}\\s*,\\s*${DATE}\\s*\\)\\s*:\\s*["\\u201c\\u2018]`);
const OWNER_SAID = /\bowner\s*,?\s*(?:said|wrote|ruled|says)\s*:?\s*["“]/i;

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const unique = (a) => [...new Set(a)];

// A title as the list builder hashes it: normalized, one space between words.
export const titleKey = (s) => normalizeText(s).replace(/\s+/g, ' ').trim();
export const titleHash = (salt, title) => hashToken(salt, titleKey(title));

function titleCandidates(line) {
  const out = [];
  const add = (s) => { const t = titleKey(s).replace(/^[\s#/*>\-]+|[\s.,;:'"`)\]]+$/g, ''); if (t.length >= 8) out.push(t); };
  add(line);
  for (const m of line.matchAll(/(["'`])(.{8,}?)\1/g)) add(m[2]);
  const i = line.search(/(?::\s|\s[-—–]\s|\/\/\s?)/);
  if (i > 0) add(line.slice(i).replace(/^(?::\s|\s[-—–]\s|\/\/\s?)/, ''));
  return unique(out);
}

// -> { problems: [rule], scan(text) => rules }
export function makeClassScanner({ ticketTeams = [], titleList = null, privateRepoNames = [] } = {}) {
  const problems = [];
  let titles = null;
  if (titleList) {
    const l = loadWordlist(titleList);
    if (!l || l.stale || l.short) problems.push({ rule: 'titlelist-unreadable', line: 0 }); else titles = l;
  }
  const teams = ticketTeams.filter((t) => /^[A-Za-z][A-Za-z0-9]{1,9}$/.test(t));
  const idRe = teams.length ? new RegExp(`(?<![A-Za-z0-9-])(?:${teams.map((t) => esc(t.toUpperCase())).join('|')})-\\d{3,}(?![A-Za-z0-9])`) : null;
  const repos = unique(privateRepoNames.map((r) => String(r).trim()).filter((r) => r.length >= 3));
  const repoRe = repos.length ? new RegExp(`(?<![A-Za-z0-9_-])(?:${repos.map(esc).join('|')})(?![A-Za-z0-9_-])`, 'i') : null;
  const scan = (text) => {
    const rules = [];
    if (OWNER_DATED.test(text) || NAME_DATED_QUOTE.test(text) || OWNER_SAID.test(text)) rules.push('owner-remark');
    if (idRe && idRe.test(text)) rules.push('ticket-id');
    if (titles) for (const c of titleCandidates(text)) if (titles.set.has(hashToken(titles.salt, c))) { rules.push('board-title'); break; }
    if (repoRe && repoRe.test(text)) rules.push('private-repo-name');
    return rules;
  };
  return { problems, scan };
}
