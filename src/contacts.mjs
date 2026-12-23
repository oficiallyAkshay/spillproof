// Contact details: a phone number, an email address or a street address that is not a standard fake, a public address
// the operator's settings name, or an exact exception from the settings. Returns rule ids only, never the matched text.
// Everything that is not a standard (a public address, an exception) comes from the settings file outside the repository.
import { lineHits } from './wordlist.mjs';
import { innerPath } from './policy.mjs';

// Standard fakes: reserved example domains and top-level names (RFC 2606), and the reserved 555 range (555-0100 to 555-0199).
const FAKE_DOMAINS = ['example.com', 'example.org', 'example.net'];
const FAKE_TLDS = new Set(['invalid', 'test', 'example', 'localhost']);
// Public addresses every repository carries: git's own ssh user and the no-reply mailboxes of the hosts.
const PUBLIC_EMAILS = new Set(['git@github.com', 'noreply@github.com', 'noreply@anthropic.com']);
const NOREPLY_HOST = /(^|\.)users\.noreply\.github\.com$/;

const EMAIL_RE = /(?<![A-Za-z0-9._%+-])([A-Za-z0-9][A-Za-z0-9._%+-]*)@((?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,})(?![A-Za-z0-9-])/g;
const PHONE_RES = [
  /(?<![\w.+-])\+\d[\d\s().-]{7,18}\d(?!\w)/g,
  /(?<![\w.+-])(?:1[\s.-])?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?![\w-])/g,
];
const ADDRESS_RE = /\b\d{1,5}[A-Za-z]?\s+(?:[A-Z][a-z]*\.?\s+){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Way|Place|Pl|Terrace|Highway|Hwy)\b/g;

const digitsOf = (s) => s.replace(/\D/g, '');
export const normalize = (kind, s) => kind === 'email' ? s.trim().toLowerCase() : kind === 'phone' ? digitsOf(s).replace(/^1(?=\d{10}$)/, '') : s.toLowerCase().replace(/[.,]/g, '').replace(/\s+/g, ' ').trim();
// What kind a settings value is: an email has an @, a phone is only digits and separators, anything else is an address.
const kindOf = (v) => v.includes('@') ? 'email' : /^\+?[\d\s().-]+$/.test(v) && digitsOf(v).length >= 7 ? 'phone' : 'address';

function fakeEmail(local, domain) {
  const d = domain.toLowerCase();
  return FAKE_DOMAINS.some((f) => d === f || d.endsWith(`.${f}`)) || FAKE_TLDS.has(d.slice(d.lastIndexOf('.') + 1)) || NOREPLY_HOST.test(d) || PUBLIC_EMAILS.has(`${local}@${d}`.toLowerCase());
}
function fakePhone(digits) {
  const n = digits.length === 11 && digits[0] === '1' ? digits.slice(1) : digits;
  return n.length === 10 && n.slice(3, 6) === '555' && n.slice(6, 8) === '01';
}

// The fault of the `fakeAllow` list of the settings file as one line, or null. An entry names one exact value in one exact file.
export function fakeAllowFault(list) {
  if (!Array.isArray(list)) return 'fakeAllow must be a list';
  for (const e of list) {
    if (!e || typeof e !== 'object' || Array.isArray(e) || Object.keys(e).some((k) => !['value', 'file', 'reason'].includes(k))) return 'a fakeAllow entry holds only value, file and reason';
    if (typeof e.value !== 'string' || !e.value.trim() || /[*?]/.test(e.value)) return 'a fakeAllow value must be the exact value, never a pattern';
    if (typeof e.file !== 'string' || !/[A-Za-z0-9]/.test(e.file) || /[*?[\]{}]/.test(e.file) || e.file.endsWith('/') || e.file.startsWith('/') || e.file.split('/').includes('..')) return 'a fakeAllow file must be one exact file path, never a pattern or a folder';
    if (typeof e.reason !== 'string' || e.reason.trim().length <= 8) return 'a fakeAllow entry needs a written reason';
  }
  return null;
}

// -> (text, file) => rule ids. `lists` are the private word lists: an exception for a value on one of them is dropped.
// `placeholders` are the mailbox names the personal-email rule already excuses at a personal provider (you@, noreply@): they stay excused.
export function makeContactScanner({ lists = [], publicContacts = [], fakeAllow = [], placeholders = null } = {}) {
  const pub = { email: new Set(), phone: new Set(), address: new Set() };
  for (const v of publicContacts) { const k = kindOf(v); pub[k].add(normalize(k, v)); }
  const exc = [];
  for (const e of fakeAllow) {
    const k = kindOf(e.value);
    // The private list and the secret hashes always win: no entry can excuse a value they know.
    if (lists.some((l) => lineHits(l, e.value) || lineHits(l, e.value.replace(/[^\w@.+-]+/g, ' ')) || (k === 'phone' && lineHits(l, digitsOf(e.value))))) continue;
    exc.push({ kind: k, value: normalize(k, e.value), file: e.file });
  }
  return function scan(text, file = '') {
    const rules = [];
    const p = file ? innerPath(file) : null;
    const ok = (kind, raw) => { const n = normalize(kind, raw); return pub[kind].has(n) || (p !== null && exc.some((e) => e.kind === kind && e.value === n && e.file === p)); };
    EMAIL_RE.lastIndex = 0; let m;
    while ((m = EMAIL_RE.exec(text))) {
      if (fakeEmail(m[1], m[2]) || ok('email', m[0]) || (placeholders && placeholders.personal.includes(m[2].toLowerCase()) && placeholders.locals.has(m[1].toLowerCase()))) continue;
      rules.push('unknown-email'); break;
    }
    phones: for (const re of PHONE_RES) {
      re.lastIndex = 0;
      while ((m = re.exec(text))) {
        const d = digitsOf(m[0]);
        if (d.length < 10 || d.length > 15 || fakePhone(d) || ok('phone', m[0])) continue;
        rules.push('unknown-phone'); break phones;
      }
    }
    ADDRESS_RE.lastIndex = 0;
    while ((m = ADDRESS_RE.exec(text))) { if (!ok('address', m[0])) { rules.push('unknown-address'); break; } }
    return rules;
  };
}
