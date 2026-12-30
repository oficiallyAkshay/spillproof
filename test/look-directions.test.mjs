import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const files = ["docs/look/data/load.js", "docs/look/rollcall/shared/app.js", "docs/look/coverage/shared/app.js", "docs/look/sentry/shared/app.js", "docs/look/atlas/shared/app.js", "docs/look/journal/shared/app.js"];
const parts = ["status", "runs", "repositories", "rules", "report", "actions"];
const names = new Set(parts.flatMap((p) => readdirSync(new URL(`contract/samples/${p}/`, root)).map((f) => f.replace(".json", ""))));

test("every literal sample the new directions read exists in contract/samples", () => {
  for (const f of files) for (const m of read(f).matchAll(/sample\("([a-z]+)",\s*"([a-z-]+)"\)/g)) assert.ok(existsSync(new URL(`contract/samples/${m[1]}/${m[2]}.json`, root)), `${f}: ${m[1]}/${m[2]}`);
});

test("every sample name in the state maps of load.js exists", () => {
  const src = read("docs/look/data/load.js");
  const maps = [...src.matchAll(/^const (HOME|REPO|RULES|CHECK|MENU) = (\{.*\});$/gm)];
  assert.equal(maps.length, 5);
  for (const [, , body] of maps) for (const m of body.matchAll(/"([a-z-]+)"/g)) {
    const v = m[1];
    if (["actions", "report", "repositories"].includes(v)) continue;
    assert.ok(names.has(v) || /^(before-first|running|unread-repo|done|failed|light|dark|full|thin|empty|all-clear|leak-open|no-record|check-running|no-list)$/.test(v), v);
  }
  for (const m of src.matchAll(/(?:sample|loadSample)\("([a-z]+)",\s*"([a-z-]+)"\)/g)) assert.ok(names.has(m[2]), m[2]);
});

test("no number is typed into the new pages as data", () => {
  for (const f of files) {
    const body = read(f).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.equal([...body.matchAll(/>\s*\d+\s*</g)].length, 0, `${f}: a digit sits between tags`);
    assert.ok(!/\b(open_now|leaks_found|repositories_checked)\s*[:=]\s*\d/.test(body), `${f}: a total is assigned a number`);
  }
});

test("every page of each direction loads its screen function", () => {
  for (const d of ["rollcall", "coverage", "sentry", "atlas", "journal"]) for (const [dir, fn] of [["overview", "overview"], ["repositories", "repositories"], ["rules", "rules"], ["check-all", "checkAll"], ["menu-bar", "menuBar"]]) {
    assert.ok(read(`docs/look/${d}/${dir}/index.html`).includes(`{ ${fn} }`), `${d}/${dir}`);
    assert.ok(read(`docs/look/${d}/shared/app.js`).includes(`export async function ${fn}(`), `${d} ${fn}`);
  }
});
