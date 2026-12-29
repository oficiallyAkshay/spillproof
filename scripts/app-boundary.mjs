// The boundary between the Mac app (app/) and the engine (src/, bin/, hooks/, rules/, action/, site/).
//   node scripts/app-boundary.mjs [root]
// The app uses nothing from src/ or bin/ and never reads the engine's own folder of the user's home; the engine uses nothing from app/.
// The one thing they share is contract/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENGINE = ['src', 'bin', 'hooks', 'rules', 'action', 'site'];
const SKIP = new Set(['.build', '.swiftpm', 'node_modules', 'dist']);

// A path into src/ or bin/, the engine's home folder, or its log file.
const APP_RULES = [
  [/(?:\.\.\/)+(?:src|bin|hooks|scripts)\b/, 'a path into the engine folders'],
  [/(?:^|[^\w])(?:src|bin)\/[\w.-]+\.(?:mjs|cjs|js)\b/, 'a file of src/ or bin/'],
  [/\.spillproof\b/, 'the engine\'s own folder of the home folder'],
  [/activity\.jsonl/, 'the engine\'s own log'],
];

function* walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

const isText = (buf) => !buf.subarray(0, 4096).includes(0);

export function checkBoundary(root = ROOT) {
  const problems = [];
  for (const file of walk(path.join(root, 'app'))) {
    const buf = fs.readFileSync(file);
    if (!isText(buf)) continue;
    const rel = path.relative(root, file);
    buf.toString('utf8').split('\n').forEach((line, i) => {
      const hit = APP_RULES.find(([re]) => re.test(line));
      if (hit) problems.push(`${rel}:${i + 1}: the app uses ${hit[1]}`);
    });
  }
  const spec = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]/g;
  for (const top of ENGINE) {
    for (const file of walk(path.join(root, top))) {
      if (!/\.(?:mjs|cjs|js|json|sh|yml|yaml)$/.test(file)) continue;
      const text = fs.readFileSync(file, 'utf8');
      const rel = path.relative(root, file);
      const inApp = (p) => { const r = path.relative(root, p); return r === 'app' || r.startsWith(`app${path.sep}`); };
      text.split('\n').forEach((line, i) => {
        if ([...line.matchAll(spec)].some((m) => m[1].startsWith('.') && inApp(path.resolve(path.dirname(file), m[1])))) problems.push(`${rel}:${i + 1}: the engine imports from app/`);
        else if (/['"`](?:\.\.\/)+app\//.test(line) || /\bapp\/(?:Sources|Tests|Package\.swift)\b/.test(line)) problems.push(`${rel}:${i + 1}: the engine names a path in app/`);
      });
    }
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = checkBoundary(process.argv[2] ? path.resolve(process.argv[2]) : ROOT);
  for (const p of problems) console.error(p);
  if (problems.length) process.exit(1);
  console.log('app-alone-no-crossing: the app and the engine do not cross');
}
