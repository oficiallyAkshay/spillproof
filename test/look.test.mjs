import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { STATES, loadState, dayList, fmtAge, fmtDuration, fmtDay, fmtClock, fmtAgo, fmtRange, zoneLabel } from "../docs/look/shared/data.mjs";

const samples = new URL("../contract/samples/", import.meta.url);
const readJson = async (p) => JSON.parse(await fs.readFile(new URL(p, samples), "utf8"));
const DIRECTIONS = ["ledger", "roster", "grid"];
const views = {};
for (const d of DIRECTIONS) views[d] = await import(`../docs/look/${d}/view.mjs`);

// Every figure a page may show: numbers of the samples, and the formats of those numbers.
function allowedTokens(data) {
  const out = new Set();
  const add = (s) => { for (const m of String(s).matchAll(/\d+/g)) out.add(String(Number(m[0]))); };
  const now = data.status ? data.status.generated_at : null;
  const walk = (v, key) => {
    if (typeof v === "number") { add(v); add(fmtAge(v)); add(fmtDuration(v)); }
    else if (typeof v === "string") {
      add(v);
      if (/^\d{4}-\d\d-\d\dT/.test(v)) { add(fmtDay(v)); add(fmtClock(v)); if (now) add(fmtAgo(now, v)); }
    } else if (Array.isArray(v)) v.forEach((x) => walk(x));
    else if (v && typeof v === "object") {
      if (v.from && v.to) add(fmtRange(v));
      for (const [k, x] of Object.entries(v)) walk(x, k);
    }
  };
  for (const part of ["status", "repositories", "runs", "rules", "report", "live", "actions", "error"]) walk(data[part]);
  add(zoneLabel("2026-12-20T08:00:00Z"));
  // The axis names every day between the first and the last time the samples hold.
  const times = [];
  JSON.stringify(data, (k, v) => { if (typeof v === "string" && /^\d{4}-\d\d-\d\dT/.test(v)) times.push(v); return v; });
  if (times.length) for (const day of dayList(times)) add(fmtDay(day));
  return out;
}

function shownTokens(html) {
  const attrs = [...html.matchAll(/(?:title|aria-label)="([^"]*)"/g)].map((m) => m[1]).join(" ");
  const text = html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ");
  return [...(text + " " + attrs).matchAll(/\d+/g)].map((m) => String(Number(m[0])));
}

test("every look state names samples that exist", async () => {
  for (const [name, s] of Object.entries(STATES)) {
    for (const part of ["status", "repositories", "runs", "rules", "report", "error"]) {
      if (s[part] == null) continue;
      await readJson(`${part}/${s[part]}.json`);
    }
    assert.ok(s.label, name);
  }
});

test("every state of the brief is drawn", () => {
  assert.deepEqual(Object.keys(STATES).sort(), ["clear", "empty", "full", "leak", "norecord", "offline", "running", "thin", "unread"]);
});

for (const dir of DIRECTIONS) {
  test(`${dir}: every number on every screen is read from the contract samples`, async () => {
    for (const name of Object.keys(STATES)) {
      const data = await loadState(name, readJson);
      const allowed = allowedTokens(data);
      const reps = data.repositories ? data.repositories.repositories.map((r) => r.name) : [];
      const uis = [];
      for (const view of ["home", "repos", "rules"]) {
        for (const extra of [{}, { checking: true }, { stopped: true }]) {
          uis.push({ state: name, view, repo: null, menu: false, ...extra });
          for (const repo of reps) uis.push({ state: name, view, repo, menu: false, ...extra });
        }
      }
      for (const ui of uis) {
        const html = views[dir].window(data, ui) + views[dir].menuPanel(data, ui);
        const seen = html.replace(/<[^>]+>/g, " ");
        assert.doesNotMatch(seen, /\b(undefined|null|NaN)\b/, `${dir} ${name} ${ui.view}: a code word is drawn as text`);
        if (ui.view === "home" && !ui.menu) assert.match(views[dir].window(data, ui), /<h1[ >]/, `${dir} ${name}: Home has a heading`);
        for (const tok of shownTokens(html)) {
          assert.ok(allowed.has(tok), `${dir} ${name} ${ui.view}: the number ${tok} is not in the samples`);
        }
      }
    }
  });

  test(`${dir}: an unknown value is never drawn as zero or clear`, async () => {
    const data = await loadState("norecord", readJson);
    const html = views[dir].window(data, { state: "norecord", view: "home", repo: null });
    assert.doesNotMatch(html.replace(/<[^>]+>/g, " "), /No leaks open/);
    assert.match(html, /Nothing recorded|Numbers stay blank|writes the first record/i);
    const unread = await loadState("unread", readJson);
    const h2 = views[dir].window(unread, { state: "unread", view: "home", repo: null }).replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(h2, /No leaks open\s*$/m);
  });
}

for (const dir of DIRECTIONS) {
  test(`${dir}: values the app does not know read Unknown and never clear`, async () => {
    const data = await loadState("full", readJson);
    data.status.leaking_now.state = "maybe";
    data.repositories.repositories[0].state = "odd";
    data.runs.runs[1].outcome = "odd";
    data.status.open_leaks[0].kind = "odd";
    for (const view of ["home", "repos", "rules"]) {
      const html = views[dir].window(data, { state: "full", view, repo: null }) + views[dir].menuPanel(data, { state: "full" });
      assert.doesNotMatch(html.replace(/<[^>]+>/g, " "), /No leaks open|undefined/);
    }
  });
  test(`${dir}: every open leak is named on Home`, async () => {
    const data = await loadState("full", readJson);
    const html = views[dir].window(data, { state: "full", view: "home", repo: null });
    for (const l of data.status.open_leaks) assert.ok(html.includes(l.repository), `${dir} names ${l.repository}`);
  });
}
