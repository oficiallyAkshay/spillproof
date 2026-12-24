// Text scanner: pattern-file entries, word lists, contacts and the class rules.
// Returns rule ids only. Never returns the matched text.
import fs from 'node:fs';
import { lineHits } from './wordlist.mjs';
import { makeContactScanner } from './contacts.mjs';
import { makeClassScanner } from './classes.mjs';

// Mailbox names the contact rule excuses at a personal provider (the public rules excuse the same names for personal-email).
export const PERSONAL_DOMAINS = ['gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'yahoo.co.in', 'ymail.com', 'outlook.com', 'hotmail.com', 'hotmail.co.uk', 'live.com', 'msn.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'pm.me', 'gmx.com', 'gmx.net', 'gmx.de', 'mail.com', 'yandex.com', 'yandex.ru', 'zoho.com', 'fastmail.com', 'fastmail.fm', 'hey.com', 'tutanota.com', 'tuta.io', 'qq.com', '163.com', '126.com', 'rediffmail.com'];
const PLACEHOLDER_MAIL_LOCAL = new Set(['you', 'user', 'name', 'noreply', 'no-reply', 'donotreply', 'email', 'mail', 'yourname', 'your.name', 'first.last']);

export function loadPatterns(file, held) {
  const patterns = []; const problems = [];
  if (!file && held === undefined) return { patterns, problems };
  let text = held;
  if (text === undefined) try { text = fs.readFileSync(file, 'utf8'); } catch { problems.push({ rule: 'pattern-file-unreadable', line: 0 }); return { patterns, problems }; }
  text.split('\n').forEach((raw, i) => {
    const l = raw.trim();
    if (!l || l.startsWith('#')) return;
    try { patterns.push(new RegExp(l, 'i')); } catch { problems.push({ rule: 'pattern-invalid', line: i + 1 }); }
  });
  return { patterns, problems };
}

// The six public kinds (addresses, hosts, home paths, personal emails) are gitleaks rules (rules/public.toml): this scanner holds
// only what gitleaks has no rule for. `contacts` ({ publicContacts, fakeAllow }) turns on the contact rules.
export function makeTextScanner({ lists = [], patterns = [], contacts = null, classes = {} } = {}) {
  const classes_ = makeClassScanner(classes); const classScan = classes_.scan;
  const contactScan = contacts ? makeContactScanner({ lists, ...contacts, placeholders: { personal: PERSONAL_DOMAINS, locals: PLACEHOLDER_MAIL_LOCAL } }) : null;
  const scan = function scan(text, file) {
    const rules = [];
    for (const p of patterns) if (p.test(text)) { rules.push('private-pattern'); break; }
    for (const l of lists) if (lineHits(l, text)) { rules.push('private-word'); break; }
    if (contactScan) rules.push(...contactScan(text, file));
    rules.push(...classScan(text));
    return rules;
  };
  scan.problems = classes_.problems;
  return scan;
}
