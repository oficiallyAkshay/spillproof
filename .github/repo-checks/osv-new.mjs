// Prints the vulnerabilities the head has that the base does not, as "package vulnerability-id", and exits 1 when there is one.
// A package whose version moved but that still has the same vulnerability is not new.
// Usage: node osv-new.mjs base.json head.json (osv-scanner JSON reports)
import fs from 'node:fs';

const holes = (file) => {
  const out = new Set();
  for (const result of JSON.parse(fs.readFileSync(file, 'utf8')).results ?? []) {
    for (const pkg of result.packages ?? []) {
      for (const v of pkg.vulnerabilities ?? []) out.add(`${pkg.package.name} ${v.id}`);
    }
  }
  return out;
};

const [baseFile, headFile] = process.argv.slice(2);
const base = holes(baseFile);
const added = [...holes(headFile)].filter((h) => !base.has(h)).sort();
for (const h of added) console.log(h);
console.log(`${added.length} new, ${base.size} already on the base branch`);
process.exit(added.length ? 1 : 0);
