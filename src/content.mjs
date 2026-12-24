// Text scanner: absolute home paths, private hostnames/IPs, pattern-file entries, word lists.
// Returns rule ids only. Never returns the matched text.
import fs from 'node:fs';
import { lineHits } from './wordlist.mjs';
import { makeContactScanner } from './contacts.mjs';
import { makeClassScanner } from './classes.mjs';

const PLACEHOLDER_USERS = new Set(['you', 'user', 'users', 'username', 'name', 'yourname', 'your-name', 'example', 'me', 'foo', 'bar', 'test', 'runner', 'shared', 'guest', 'someone', 'alice', 'bob', 'ubuntu', 'node', 'vscode', 'app', 'build', 'circleci', 'runneradmin', 'jenkins', 'ec2-user', 'root', 'home', 'xxx', 'x', 'dev', 'developer', 'admin', 'tester', 'sample', 'demo', 'codespace', 'gitpod', 'vagrant', 'pi', 'someuser', 'yourusername', 'your_name', 'myuser', 'fakeuser', 'madeup']);

// Mailbox providers whose addresses belong to a person, not a project. Placeholders (example.*, .invalid,
// noreply, you@...) are never in this list or are excused below.
export const PERSONAL_DOMAINS = ['gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'yahoo.co.in', 'ymail.com', 'outlook.com', 'hotmail.com', 'hotmail.co.uk', 'live.com', 'msn.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'pm.me', 'gmx.com', 'gmx.net', 'gmx.de', 'mail.com', 'yandex.com', 'yandex.ru', 'zoho.com', 'fastmail.com', 'fastmail.fm', 'hey.com', 'tutanota.com', 'tuta.io', 'qq.com', '163.com', '126.com', 'rediffmail.com'];
const PERSONAL_RE = new RegExp(`(?<![A-Za-z0-9._%+-])([A-Za-z0-9][A-Za-z0-9._%+-]*)@(?:${PERSONAL_DOMAINS.map((d) => d.replace(/\./g, '\\.')).join('|')})(?![A-Za-z0-9-])`, 'gi');
const PLACEHOLDER_MAIL_LOCAL = new Set([...PLACEHOLDER_USERS, 'noreply', 'no-reply', 'donotreply', 'do-not-reply', 'email', 'mail', 'your.name', 'first.last', 'firstname.lastname', 'yourname', 'your-email', 'youremail', 'jane.doe.example']);
// Tailscale: CGNAT range, the /10 block of 100.x (second octet 64 to 127) and MagicDNS names under ts.net.
const TAILSCALE_IP_RE = /(?<![\d.])100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}(?![\d]|\.\d)/;
const TAILSCALE_HOST_RE = /(?<![a-z0-9-])(?:[a-z0-9-]+\.)+ts\.net(?![a-z0-9-])/i;

// { patterns, problems: [{ rule, line }] }: an unreadable file or a line that does not compile is a problem, never a silent skip.
const CODE_FILE_RE = /\.(?:mjs|cjs|js|jsx|ts|tsx)$/i;
const HOST_RE_G = /\b[a-z0-9][a-z0-9-]*\.(?:local|lan|internal)\b/gi;

// Blanks the strings and comments of one code line (same length), so what is left is code only. A line that
// ends inside a string, a template or a block comment, or that starts like a comment continuation, cannot be
// told from prose: it returns null and the caller refuses.
function codeOnly(line) {
  if (/^\s*(?:\*|\/\*|\/\/)/.test(line)) return null;
  let out = ''; let q = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '\\') { out += '  '; i++; continue; }
      if (c === q) q = null;
      out += ' '; continue;
    }
    if (c === '"' || c === "'" || c === '`') { q = c; out += ' '; continue; }
    if (c === '/' && line[i + 1] === '/') { out += ' '.repeat(line.length - i); return out; }
    if (c === '/' && line[i + 1] === '*') { const e = line.indexOf('*/', i + 2); if (e < 0) return null; out += ' '.repeat(e + 2 - i); i = e + 1; continue; }
    out += c;
  }
  return q ? null : out;
}

// In a code file, a name ending in local, lan or internal that sits in code (not in a string, a comment or a URL)
// is a property access. Anything that cannot be told apart from a machine name stays a hostname.
function hostInCode(text) {
  const code = codeOnly(text);
  if (code === null) return true;
  HOST_RE_G.lastIndex = 0; let m;
  while ((m = HOST_RE_G.exec(text))) {
    if (code.slice(m.index, m.index + m[0].length) !== m[0]) return true;
    const next = code[m.index + m[0].length];
    const ok = next === undefined ? /[=(;{]/.test(code) : /[.()[\],;:?=<>!&|+\-*/%}]/.test(next) || /\s/.test(next) && /[=(;{]/.test(code);
    if (!ok) return true;
  }
  return false;
}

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

// `contacts` ({ publicContacts, fakeAllow }, from the settings file) turns on the contact rules: unknown phone, email and address.
export function makeTextScanner({ lists = [], patterns = [], allowedUsers = [], policy = null, contacts = null, classes = {} } = {}) {
  const classes_ = makeClassScanner(classes); const classScan = classes_.scan;
  const contactScan = contacts ? makeContactScanner({ lists, ...contacts, placeholders: { personal: PERSONAL_DOMAINS, locals: PLACEHOLDER_MAIL_LOCAL } }) : null;
  const okUsers = new Set([...PLACEHOLDER_USERS, ...allowedUsers.map((u) => u.toLowerCase()), ...(policy ? policy.placeholderUsers : [])]);
  const hostIgnore = policy && policy.hostnameIgnore.length ? new RegExp(`(?<![a-z0-9-])(?:${policy.hostnameIgnore.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![a-z0-9-])`, 'gi') : null;
  const userRes = [/\/Users\/([A-Za-z0-9._-]+)/g, /\/home\/([A-Za-z0-9._-]+)/g, /[A-Za-z]:\\+Users\\+([A-Za-z0-9._-]+)/g];
  const hostRe = /\b[a-z0-9][a-z0-9-]*\.(?:local|lan|internal)\b/i;
  const ipRe = /\b(?:192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/;
  // The two new ranges also appear inside version strings, so they need the dotted-number guards the Tailscale rule uses.
  const octet = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
  // The four standard range names (network/prefix) are public constants, not an address of anyone's network.
  const rangeNames = /(?<![\d.])(?:10\.0\.0\.0\/8|169\.254\.0\.0\/16|172\.16\.0\.0\/12|192\.168\.0\.0\/16)(?!\d)/g;
  const ipRe2 = new RegExp(`(?<![\\d.])(?:10\\.${octet}|169\\.254)\\.${octet}\\.${octet}(?![\\d]|\\.\\d)`);
  const scan = function scan(text, file) {
    const rules = [];
    for (const re of userRes) {
      re.lastIndex = 0; let m;
      while ((m = re.exec(text))) { if (!okUsers.has(m[1].toLowerCase())) { rules.push('private-path'); break; } }
    }
    const hostText = hostIgnore ? text.replace(hostIgnore, ' ') : text;
    if (hostRe.test(hostText) && !(CODE_FILE_RE.test(file || '') && !hostInCode(hostText))) rules.push('hostname');
    const ipText = text.replace(rangeNames, ' ');
    if (ipRe.test(ipText) || ipRe2.test(ipText)) rules.push('private-ip');
    PERSONAL_RE.lastIndex = 0; let em;
    while ((em = PERSONAL_RE.exec(text))) { if (!PLACEHOLDER_MAIL_LOCAL.has(em[1].toLowerCase())) { rules.push('personal-email'); break; } }
    if (TAILSCALE_IP_RE.test(text)) rules.push('tailscale-ip');
    if (TAILSCALE_HOST_RE.test(text)) rules.push('tailscale-host');
    for (const p of patterns) if (p.test(text)) { rules.push('private-pattern'); break; }
    for (const l of lists) if (lineHits(l, text)) { rules.push('private-word'); break; }
    if (contactScan) rules.push(...contactScan(text, file));
    rules.push(...classScan(text));
    return rules;
  };
  scan.problems = classes_.problems;
  return scan;
}
