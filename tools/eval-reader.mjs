#!/usr/bin/env node
// Measures a reader on the invented sample set: `node tools/eval-reader.mjs [--samples file] -- <reader program> [args...]`.
// Prints the counts of misses (a private sample the reader passed) and false alarms (a harmless sample it held), and the ids of
// both. A sample that got no answer counts as held. Prints no sample text. Use it to choose the cheapest reader that passes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runReader } from '../src/reading.mjs';

export const SAMPLES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'test', 'reading-samples.json');

export function evaluate(command, samples = JSON.parse(fs.readFileSync(SAMPLES, 'utf8')), ms = 60000) {
  const misses = []; const falseAlarms = []; let noAnswer = 0;
  for (const s of samples) {
    const reply = runReader(command, { kind: s.kind, text: s.text }, ms);
    if (!reply) noAnswer++;
    const held = !reply || reply.verdict === 'hold';
    if (s.private && !held) misses.push(s.id);
    if (!s.private && held) falseAlarms.push(s.id);
  }
  return { total: samples.length, private: samples.filter((s) => s.private).length, harmless: samples.filter((s) => !s.private).length, misses, falseAlarms, noAnswer };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  let file; if (a[0] === '--samples') { file = a[1]; a.splice(0, 2); }
  if (a[0] === '--') a.shift();
  if (!a.length) { console.error('usage: eval-reader.mjs [--samples file] -- <reader program> [args...]'); process.exit(2); }
  const r = evaluate(a, file ? JSON.parse(fs.readFileSync(file, 'utf8')) : undefined);
  console.log(`samples ${r.total} (private ${r.private}, harmless ${r.harmless}): misses ${r.misses.length} [${r.misses.join(' ')}], false alarms ${r.falseAlarms.length} [${r.falseAlarms.join(' ')}], no answer ${r.noAnswer}`);
  process.exit(r.misses.length || r.noAnswer ? 1 : 0);
}
