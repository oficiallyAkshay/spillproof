// Message exports, private notes and databases, found by file name and by content. Rule ids only, never text.
//   database-file   a SQLite file (its first bytes), a SQL dump, or a file of many INSERT lines
//   message-export  a chat or mail export (WhatsApp lines, a mail box or message, a Slack or Telegram JSON export, a contact card)
//   private-notes   a notes folder or file by name, or a note with its front matter
export const SQLITE_MAGIC = 'SQLite format 3';

const NOTE_PATHS = [/(^|\/)\.claude\/(.+\/)?memory(\/|$)/i, /(^|\/)MEMORY\.md$/, /(^|\/)projects\/[^/]+\/inbox(\/|\.|$)/i];
export const NOTE_FRONT = /^---\n[\s\S]*?\bmetadata:\s*\n\s+type:\s*(?:user|feedback|project|reference)\b/;
export const isNotePath = (p) => NOTE_PATHS.some((re) => re.test(p));

const DB_NAME = /\.(?:sqlite3?|db3?|sdb|mdb|accdb|ldb|realm)$/i;
const MSG_NAME = /(^|\/)(?:chat\.db|_chat\.txt|WhatsApp Chat[^/]*|[^/]*\.(?:mbox|eml|emlx|pst|ost|vcf))$/i;

// The rule a file name gives, or null.
export function nameRule(p) {
  if (isNotePath(p)) return 'private-notes';
  if (DB_NAME.test(p)) return 'database-file';
  if (MSG_NAME.test(p)) return 'message-export';
  return null;
}

// First bytes of a binary file: SQLite.
export const bytesRule = (buf) => buf && buf.length >= SQLITE_MAGIC.length && buf.toString('latin1', 0, SQLITE_MAGIC.length) === SQLITE_MAGIC ? 'database-file' : null;

const WHATSAPP = /^‎?\[?\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s?[AaPp][Mm])?\]?(?:\s-)?\s[^:\n]{1,60}:\s/;
const INSERT = /^\s*INSERT\s+INTO\s/i;
const count = (lines, re) => { let n = 0; for (const l of lines) if (re.test(l)) n++; return n; };

// The rule the text of a whole file gives (a code file's INSERT lines are queries it runs, not rows) (or of all the lines a push adds to it), or null.
const CODE_FILE = /\.(?:mjs|cjs|js|jsx|ts|tsx|mts|cts|vue|svelte|astro|py|rb|go|rs|java|kt|swift|c|h|cc|cpp|cs|php)$/i;
export function textRule(text, file = '') {
  const lines = text.split('\n');
  if (text.startsWith(SQLITE_MAGIC)) return 'database-file';
  if (/^-- (?:MySQL dump|PostgreSQL database dump)\b/m.test(text) || (/^PRAGMA foreign_keys/m.test(text) && /^BEGIN TRANSACTION/m.test(text)) || (!CODE_FILE.test(file) && count(lines, INSERT) >= 3)) return 'database-file';
  if (count(lines, WHATSAPP) >= 3) return 'message-export';
  if (/^BEGIN:VCARD/m.test(text)) return 'message-export';
  const head = lines.slice(0, 60);
  if (count(head, /^From:\s/i) && count(head, /^To:\s/i) && count(head, /^Subject:\s/i)) return 'message-export';
  if (count(lines, /^From \S+ .*\d{4}\s*$/) && /^(?:Message-ID|Subject|X-Mailer):/im.test(text)) return 'message-export';
  const j = (re) => (text.match(re) || []).length;
  if (j(/"client_msg_id"\s*:/g) >= 2 || j(/"is_from_me"\s*:/g) >= 2 || (j(/"from_id"\s*:/g) >= 2 && /"(?:text_entities|date_unixtime)"\s*:/.test(text))) return 'message-export';
  if (NOTE_FRONT.test(text)) return 'private-notes';
  return null;
}
