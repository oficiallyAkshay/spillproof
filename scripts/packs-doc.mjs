// Writes the list of rule packs into docs/guide.md between its markers, from rules/public.toml. `--check` only compares.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../src/selfcheck.mjs';
import { packsMarkdown, GUIDE_BEGIN, GUIDE_END } from '../src/packs.mjs';

const GUIDE = path.join(ROOT, 'docs', 'guide.md');
export function guideWith(text) {
  const a = text.indexOf(GUIDE_BEGIN); const b = text.indexOf(GUIDE_END);
  if (a < 0 || b < a) throw new Error('docs/guide.md has no pack markers');
  return `${text.slice(0, a + GUIDE_BEGIN.length)}\n\n${packsMarkdown()}\n\n${text.slice(b)}`;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const cur = fs.readFileSync(GUIDE, 'utf8'); const next = guideWith(cur);
  if (process.argv.includes('--check')) { if (cur !== next) { console.error('docs/guide.md is out of date: run node scripts/packs-doc.mjs'); process.exit(1); } } else fs.writeFileSync(GUIDE, next);
}
