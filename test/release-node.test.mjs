import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const text = readFileSync(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");

// Split the steps of the file: each starts with "      - " at the step indent.
function steps(yml) {
  const out = [];
  for (const line of yml.split("\n")) {
    if (/^ {6}- /.test(line)) out.push(line + "\n");
    else if (out.length && !/^\s*#/.test(line)) out[out.length - 1] += line + "\n";
  }
  return out;
}

// Return the problem found, or null when the publish step runs on Node 24 or newer.
function problem(yml) {
  const list = steps(yml);
  const pub = list.findIndex((s) => /name:\s*publish on npm\b/.test(s));
  if (pub < 0) return "no 'publish on npm' step";
  const isNode = (s) => /uses:\s*actions\/setup-node@/.test(s);
  const major = (s) => Number((s.match(/node-version:\s*["']?(\d+)/) || [])[1] || 0);
  let last = -1;
  for (let i = 0; i < pub; i++) if (isNode(list[i]) && major(list[i]) >= 24) last = i;
  if (last < 0) return "no Node 24 setup before 'publish on npm'";
  for (let i = last + 1; i < pub; i++) {
    if (isNode(list[i])) return "a setup-node step that is not Node 24 or newer follows the last Node 24 setup";
    if (/uses:\s*outcome-factory\/shipsheet@/.test(list[i])) return "a Shipsheet step follows the last Node 24 setup";
  }
  return null;
}

test("release.yml publishes on npm with Node 24 after the Shipsheet steps", () => {
  assert.equal(problem(text), null);
});

test("the check fails when Shipsheet or an older Node comes after the last Node 24 setup", () => {
  const node24 = '      - uses: actions/setup-node@abc # v7\n        with:\n          node-version: "24"\n';
  const node22 = node24.replace('"24"', '"22"');
  const ship = "      - uses: outcome-factory/shipsheet@abc\n";
  const pub = "      - name: publish on npm\n        run: npm publish\n";
  assert.equal(problem(node24 + pub), null);
  assert.match(problem(node24 + ship + pub), /Shipsheet/);
  assert.match(problem(node24 + node22 + pub), /not Node 24/);
  assert.match(problem(ship + pub), /no Node 24/);
});
