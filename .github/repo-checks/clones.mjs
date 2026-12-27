// Writes the copies jscpd found as a Markdown list, the copies that touch a file of this pull request first.
// Usage: node clones.mjs jscpd-report.json changed-files.txt
import fs from 'node:fs';

const [reportFile, changedFile] = process.argv.slice(2);
const report = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
const changed = new Set(fs.readFileSync(changedFile, 'utf8').split('\n').filter(Boolean));
const line = (c) => `- ${c.firstFile.name}:${c.firstFile.start}-${c.firstFile.end} and ${c.secondFile.name}:${c.secondFile.start}-${c.secondFile.end} (${c.lines} lines)`;
const touches = (c) => changed.has(c.firstFile.name) || changed.has(c.secondFile.name);
const all = report.duplicates ?? [];
const fresh = all.filter(touches);
const old = all.filter((c) => !touches(c));
const out = ['## jscpd: copies of code', '', `${fresh.length} touch a file of this pull request, ${old.length} do not.`];
if (fresh.length) out.push('', '### Touch this pull request', ...fresh.map(line));
if (old.length) out.push('', '### Already on the base branch', ...old.map(line));
console.log(out.join('\n'));
for (const c of fresh) console.log(`::warning file=${c.firstFile.name},line=${c.firstFile.start}::copy of ${c.secondFile.name}:${c.secondFile.start}`);
