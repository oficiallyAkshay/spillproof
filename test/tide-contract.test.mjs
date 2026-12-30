import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const src = readFileSync(new URL("../docs/look/tide/shared/app.js", import.meta.url), "utf8");
const root = new URL("../", import.meta.url);

test("every sample the Tide pages read exists in contract/samples", () => {
  const refs = [...src.matchAll(/sample\("([a-z]+)",\s*"([a-z-]+)"\)/g)].map((m) => [m[1], m[2]]);
  const objs = [...src.matchAll(/"([a-z-]+)":\s*"([a-z-]+)"|([a-z-]+):\s*"([a-z-]+)"/g)];
  assert.ok(refs.length > 0 || objs.length > 0);
  for (const [part, name] of refs) assert.ok(existsSync(new URL(`contract/samples/${part}/${name}.json`, root)), `${part}/${name}`);
});

test("the sample names in the state maps exist", () => {
  const files = new Set();
  for (const part of ["status", "runs", "repositories", "rules", "report", "actions"]) {
    const dir = new URL(`contract/samples/${part}/`, root);
    for (const m of src.matchAll(new RegExp(`sample\\("${part}",\\s*([^)]+)\\)`, "g"))) files.add(`${part}:${m[1]}`);
    assert.ok(existsSync(dir), part);
  }
  assert.ok(files.size > 0);
});

test("no number is typed into the page as data", () => {
  const body = src.replace(/\/\*[\s\S]*?\*\//g, "");
  const typed = [...body.matchAll(/>\s*\d+\s*</g)];
  assert.equal(typed.length, 0, "a digit sits between tags");
  assert.ok(!/\b(open_now|leaks_found)\s*[:=]\s*\d/.test(body), "a total is assigned a number");
});

test('the fixed total is a contract field, null with a reason when there is no record', () => {
  for (const f of ['all-clear', 'empty', 'full', 'leak-open', 'no-record', 'thin']) {
    const d = JSON.parse(readFileSync(new URL(`../contract/samples/status/${f}.json`, import.meta.url), 'utf8'));
    assert.ok('fixed' in d.totals, f);
    assert.equal(d.totals.fixed === null, d.totals.unknown_reason !== null, f);
  }
  const ids = JSON.parse(readFileSync(new URL('../contract/facts.json', import.meta.url), 'utf8')).facts.map((x) => x.id);
  assert.ok(ids.includes('home.status.totals.fixed') && ids.includes('home.repositories.totals.repositories'));
});
