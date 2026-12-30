/* The Spillproof app drawings: every number on a screen is read from a contract sample through a contract field.
   Each view model carries its numbers as facts { value, path, reason }; this test resolves every fact's path
   in the sample files and compares. It also scans the drawing code for arithmetic on contract numbers. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { STATES, sources, homeModel, reposModel, rulesModel, checkModel, allFacts } from "../docs/look/spillproof/kit/model.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const look = join(root, "docs", "look", "spillproof");
const sample = (kind, file) => JSON.parse(readFileSync(join(root, "contract", "samples", kind, file + ".json"), "utf8"));
const REASONS = ["no_record", "not_checked", "unreadable", "engine_unavailable", "check_running"];
const resolve = (a, path) => path.replace(/\[(\d+)\]/g, ".$1").split(".").reduce((o, k) => (o == null ? o : o[k]), a);

function answers(screen, state) {
  const src = sources(screen, state), a = { src };
  for (const k of ["status", "runs", "repositories", "rules", "report", "action"]) if (src[k]) a[k] = sample(src[k][0], src[k][1]);
  return a;
}
function models(screen, a) {
  const flags = { running: a.src.running };
  if (screen === "home") return [homeModel(a, flags), reposModel(a, flags)];
  if (screen === "repositories") return [reposModel(a, flags), homeModel({ ...a, runs: null }, flags)];
  if (screen === "rules") return [rulesModel(a)];
  if (screen === "menu-bar") return [homeModel({ ...a, runs: null, repositories: null }, flags)].concat(a.report ? [checkModel(a)] : []);
  return [checkModel(a)];
}

for (const [screen, states] of Object.entries(STATES)) {
  for (const state of states) {
    test(`${screen} / ${state}: every number is a contract field`, () => {
      const a = answers(screen, state);
      const facts = models(screen, a).flatMap((m) => allFacts(m));
      for (const f of facts) {
        const real = resolve(a, f.path);
        assert.equal(f.value, real === undefined ? null : real, `${f.path} must equal the sample`);
        if (f.value == null) assert.ok(REASONS.includes(f.reason), `${f.path} is unknown and needs a reason, got ${f.reason}`);
        else assert.equal(f.reason, null, `${f.path} has a value so it has no reason`);
      }
    });
  }
}

test("unknown is never turned into 0", () => {
  const a = answers("home", "no-record");
  const m = homeModel(a, {});
  for (const f of m.figures) { assert.equal(f.fact.value, null); assert.equal(f.fact.reason, "no_record"); }
  assert.equal(m.verdict.tone, "unknown");
  const e = homeModel(answers("home", "empty"), {});
  assert.equal(e.verdict.words, "Nothing checked yet", "no check yet is not clear");
});

test("every sample file a state names exists", () => {
  for (const [screen, states] of Object.entries(STATES)) for (const s of states) answers(screen, s);
});

test("drawing code does no arithmetic on contract numbers", () => {
  const files = [];
  for (const d of ["verdict", "board", "timeline"]) for (const f of readdirSync(join(look, d))) if (f.endsWith(".mjs")) files.push(join(look, d, f));
  for (const f of ["parts.mjs", "dom.mjs", "words.mjs"]) files.push(join(look, "kit", f));
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    if (f.endsWith("words.mjs")) continue; /* unit words for an age or a duration: milliseconds to minutes, the only conversion made */
    assert.ok(!/\.reduce\(|parseInt|Number\(|toFixed|Math\.round|Math\.floor\(\s*[a-z.]*\.(value|count|total)/.test(src), `${f}: no sums or rounding of contract numbers`);
    if (f.endsWith("dom.mjs")) continue; /* icon geometry only */
    for (const m of src.matchAll(/"([^"\n]*)"/g)) {
      const t = m[1];
      assert.ok(!/(^|[^\w-])\d+([^\w%]|$)/.test(t), `${f}: a typed number in text: "${t}"`);
    }
  }
});

test("the three directions each draw all five screens", () => {
  for (const d of ["verdict", "board", "timeline"]) {
    const src = readFileSync(join(look, d, "app.mjs"), "utf8");
    for (const s of ["home", "repositories", "rules", "menuBar", "checkAll"]) assert.ok(new RegExp("function " + s).test(src), `${d} draws ${s}`);
  }
});
