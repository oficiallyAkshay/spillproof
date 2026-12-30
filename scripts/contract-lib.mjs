// The contract between the app and the engine: loads the schemas, samples and facts of contract/, and checks one part at a time.
// It holds a small JSON Schema checker (the keywords the contract uses), so the package keeps no dependency.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PARTS = ['status', 'repositories', 'runs', 'rules', 'report', 'actions', 'error'];
const SCREENS = ['home', 'repositories', 'rules', 'menu_bar', 'check_now'];
const DRAFT = 'https://json-schema.org/draft/2020-12/schema';
// The sample names each part must hold.
const NEED = {
  status: ['full', 'thin', 'empty', 'all-clear', 'leak-open', 'no-record'],
  repositories: ['full', 'thin', 'empty', 'all-clear', 'leak-open', 'no-record', 'unreadable-repo'],
  runs: ['full', 'thin', 'empty', 'all-clear', 'leak-open'],
  rules: ['full', 'thin'],
  report: ['full', 'thin', 'empty', 'all-clear', 'leak-open', 'no-record', 'unreadable-repo'],
  actions: ['start-request', 'start-response', 'start-again-response', 'stop-request', 'stop-response', 'stop-again-response', 'join-request', 'join-response', 'join-empty-response'],
  error: ['engine_unavailable', 'bad_request', 'range_invalid', 'unknown_run', 'version_unsupported', 'internal_fault'],
};

export function loadContract(dir = path.join(ROOT, 'contract'), { schemasOnly = false } = {}) {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const schemas = { common: read('common.schema.json') };
  const samples = {};
  for (const p of PARTS) {
    schemas[p] = read(`${p}.schema.json`);
    samples[p] = {};
    if (schemasOnly) continue;
    const sd = path.join(dir, 'samples', p);
    for (const f of fs.existsSync(sd) ? fs.readdirSync(sd).sort() : []) samples[p][f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(sd, f), 'utf8'));
  }
  return { schemas, samples, facts: schemasOnly ? null : read('facts.json'), commands: schemasOnly ? null : read('commands.json') };
}

export function deref(node, file, schemas) {
  let n = node;
  let f = file;
  while (n && n.$ref) {
    const [name, frag] = n.$ref.split('#');
    if (name) f = name.replace(/\.schema\.json$/, '');
    n = frag.split('/').slice(1).reduce((o, k) => o[k], schemas[f]);
  }
  return [n, f];
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isType = (t, v) => (t === 'integer' ? Number.isInteger(v) : t === 'number' ? typeof v === 'number' : t === 'null' ? v === null
  : t === 'array' ? Array.isArray(v) : t === 'object' ? v !== null && typeof v === 'object' && !Array.isArray(v) : typeof v === t);

// open: the reader of an older version. A field it does not know is ignored, as the app ignores it.
export function validate(contract, part, data, options = {}) {
  const { schemas } = contract;
  let open = options.open === true;
  const errs = [];
  const walk = (node0, file, v, at) => {
    const [node, f] = deref(node0, file, schemas);
    const bad = (m) => errs.push(`${at || '$'}: ${m}`);
    if ('const' in node && !same(node.const, v)) return bad('not the fixed value');
    if (node.enum && !node.enum.some((e) => same(e, v))) return bad('not in the closed list');
    if (node.type && ![].concat(node.type).some((t) => isType(t, v))) return bad(`not of type ${node.type}`);
    if (typeof v === 'string') {
      if (node.pattern && !new RegExp(node.pattern, 'u').test(v)) bad('does not match the fixed pattern');
      if (node.maxLength !== undefined && v.length > node.maxLength) bad('too long');
    }
    if (typeof v === 'number') {
      if (node.minimum !== undefined && v < node.minimum) bad('below the minimum');
      if (node.maximum !== undefined && v > node.maximum) bad('above the maximum');
    }
    if (Array.isArray(v)) {
      if (node.maxItems !== undefined && v.length > node.maxItems) bad('too many items');
      if (node.items) v.forEach((x, i) => walk(node.items, f, x, `${at}[${i}]`));
    }
    if (isType('object', v)) {
      for (const k of node.required || []) if (!(k in v)) bad(`missing ${k}`);
      for (const [k, x] of Object.entries(v)) {
        if (node.properties?.[k]) walk(node.properties[k], f, x, `${at}.${k}`);
        else if (node.additionalProperties === false && !open) bad(`field ${k} is not in the contract`);
      }
    }
    for (const key of ['oneOf', 'anyOf']) {
      if (!node[key]) continue;
      const fits = (b) => { const e = errs.length; walk(b, f, v, at); const ok = errs.length === e; errs.length = e; return ok; };
      // A shape is told from the others by the fields it knows: unknown fields count only when no shape fits without them.
      const was = open;
      open = false;
      let n = node[key].filter(fits).length;
      open = was;
      if (n === 0 && open) n = node[key].filter(fits).length;
      if (key === 'oneOf' ? n !== 1 : n < 1) bad(`matches ${n} of the ${key} shapes`);
    }
  };
  walk(schemas[part], part, data, '');
  return errs;
}

// Every field path a schema (all its shapes) can hold: name, name.child, name[].child.
function schemaPaths(contract, part) {
  const out = new Set();
  const walk = (n0, file, prefix) => {
    const [n, f] = deref(n0, file, contract.schemas);
    for (const b of [...(n.oneOf || []), ...(n.anyOf || [])]) walk(b, f, prefix);
    if (n.items) walk(n.items, f, `${prefix}[]`);
    for (const [k, v] of Object.entries(n.properties || {})) { const p = prefix ? `${prefix}.${k}` : k; out.add(p); walk(v, f, p); }
  };
  walk(contract.schemas[part], part, '');
  return out;
}

function dataPaths(v, prefix, out) {
  if (Array.isArray(v)) v.forEach((x) => dataPaths(x, `${prefix}[]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { const p = prefix ? `${prefix}.${k}` : k; out.add(p); dataPaths(x, p, out); }
}

// The text rule: every string is a closed list, a fixed value or a fixed pattern; only a repository name is free-form, and its pattern
// has no space, no slash and no colon. Every object closes its field list.
function textProblems(contract, part) {
  const problems = [];
  const { $defs } = contract.schemas.common;
  const fixed = new Set(['time', 'run_id', 'cursor', 'action_key'].map((k) => $defs[k].pattern));
  const repo = $defs.repo_name.pattern;
  const walk = (n0, file, at) => {
    const [n, f] = deref(n0, file, contract.schemas);
    if ([].concat(n.type || []).includes('string') && !n.enum && !('const' in n) && !fixed.has(n.pattern) && n.pattern !== repo) problems.push(`${at}: free text`);
    if (n.properties && n.additionalProperties !== false) problems.push(`${at}: the field list is open`);
    for (const b of [...(n.oneOf || []), ...(n.anyOf || [])]) walk(b, f, at);
    if (n.items) walk(n.items, f, `${at}[]`);
    for (const [k, v] of Object.entries(n.properties || {})) walk(v, f, `${at}.${k}`);
  };
  walk(contract.schemas[part], part, part);
  if (/^[^\s/:]*$/.test('a b') || /^[^\s/:]*$/.test('a/b')) problems.push('repo_name pattern is not tested');
  if (new RegExp(repo, 'u').test('a b') || new RegExp(repo, 'u').test('src/a.txt') || new RegExp(repo, 'u').test('a:b')) problems.push('repository name pattern lets text or a path in');
  return problems;
}

const total = (finds) => finds.by_kind.reduce((s, k) => s + k.count, 0);
const findsProblems = (finds, at) => {
  const p = [];
  if (finds.total !== null && total(finds) !== finds.total) p.push(`${at}: by_kind does not add up to total`);
  if (new Set(finds.by_kind.map((k) => k.kind)).size !== finds.by_kind.length) p.push(`${at}: a kind is listed twice`);
  return p;
};

// The totals of a sample add up: parts to whole, lists to counts, states to their lists.
const SUMS = {
  status(d) {
    const p = [];
    const { totals: t, open_leaks: open, leaking_now: l } = d;
    if (d.range.from > d.range.to) p.push('range ends before it starts');
    if (t.unknown_reason === null) {
      if (t.by_kind.reduce((s, k) => s + k.count, 0) !== t.leaks_found) p.push('totals.by_kind does not add up to leaks_found');
      if (new Set(t.by_kind.map((k) => k.kind)).size !== t.by_kind.length) p.push('totals.by_kind lists a kind twice');
      if (t.open_now !== open.length) p.push('open_now is not the number of open leaks');
      if (t.repositories_checked > 0 && t.runs === 0) p.push('repositories were checked in no run');
    }
    if (l.state === 'yes' && !open.length) p.push('leaking now with no open leak');
    if (l.state === 'no' && open.length) p.push('not leaking with open leaks');
    if (l.state === 'unknown' && open.length) p.push('leaking unknown with open leaks listed');
    return p;
  },
  repositories(d) {
    const p = [];
    const { totals: t, repositories: r } = d;
    if (t.repositories !== r.length) p.push('totals.repositories is not the number of repositories');
    if (t.by_state.reduce((s, x) => s + x.count, 0) !== t.repositories) p.push('by_state does not add up to repositories');
    if (new Set(t.by_state.map((x) => x.state)).size !== t.by_state.length) p.push('by_state lists a state twice');
    for (const x of t.by_state) if (x.count !== r.filter((y) => y.state === x.state).length) p.push(`by_state ${x.state} differs from the list`);
    r.forEach((x, i) => {
      p.push(...findsProblems(x.finds, `repositories[${i}].finds`));
      if (x.state === 'clear' && x.finds.total !== 0) p.push(`repositories[${i}]: clear with finds or unknown finds`);
      if (x.state === 'leak_open' && !(x.finds.total > 0)) p.push(`repositories[${i}]: leak open with no finds`);
      if (['unreadable', 'not_checked'].includes(x.state) && x.finds.total !== null) p.push(`repositories[${i}]: finds known for a repository that was not read`);
    });
    return p;
  },
  runs(d) {
    const p = [];
    const { page, runs } = d;
    if (runs.length > page.size) p.push('more runs than the page size');
    if (page.next_cursor !== null && runs.length >= page.total) p.push('a next page for a last page');
    if (page.next_cursor === null && runs.length > page.total) p.push('more runs than the total');
    runs.forEach((x, i) => {
      if (i && runs[i - 1].started_at < x.started_at) p.push(`runs[${i}] is newer than the one before it`);
      p.push(...findsProblems(x.finds, `runs[${i}].finds`));
      if (x.outcome === 'running' && x.duration_ms.value !== null) p.push(`runs[${i}]: a running check has a duration`);
      if (x.outcome === 'clear' && x.finds.total !== 0) p.push(`runs[${i}]: clear with finds`);
      if (x.outcome === 'leaks_found' && !(x.finds.total > 0)) p.push(`runs[${i}]: leaks found with no finds`);
    });
    return p;
  },
  rules(d) {
    return new Set(d.checks.map((c) => c.id)).size === d.checks.length ? [] : ['a check is listed twice'];
  },
  report(d) {
    const p = [...findsProblems(d.totals, 'totals')];
    const known = d.results.filter((r) => r.finds.total !== null);
    if (d.results.length !== d.repositories_checked) p.push('results are not the repositories checked');
    if (d.repositories_checked > d.repositories_total) p.push('more checked than the total');
    if (d.results.filter((r) => r.state === 'unreadable').length !== d.repositories_unreadable) p.push('repositories_unreadable differs from the results');
    if (d.state === 'finished' && d.repositories_checked !== d.repositories_total) p.push('finished without every repository');
    if ((d.state === 'none') !== (d.run_id === null)) p.push('run_id does not match the state');
    if (d.state === 'none' && !(d.finished_at.value === null && d.finished_at.unknown_reason === 'no_record')) p.push('finished_at does not match the state');
    if (d.state !== 'none' && (d.state === 'running') !== (d.finished_at.value === null && d.finished_at.unknown_reason === 'check_running')) p.push('finished_at does not match the state');
    if (d.totals.total !== null && d.totals.total !== known.reduce((s, r) => s + r.finds.total, 0)) p.push('totals do not add up from the results');
    if (d.totals.total === null && known.length) p.push('totals unknown with known results');
    if (d.totals.total !== null && !known.length && d.results.length) p.push('totals known with no readable result');
    d.results.forEach((r, i) => {
      p.push(...findsProblems(r.finds, `results[${i}].finds`));
      if (r.state === 'unreadable' && r.finds.total !== null) p.push(`results[${i}]: finds known for an unreadable repository`);
      if (r.state === 'clear' && r.finds.total !== 0) p.push(`results[${i}]: clear with finds`);
      if (r.state === 'leak_open' && !(r.finds.total > 0)) p.push(`results[${i}]: leak open with no finds`);
    });
    return p;
  },
  actions(d) {
    if (!d.result) return [];
    const needsRun = ['started', 'already_running', 'joined', 'stopped'].includes(d.result);
    return needsRun === (d.run_id !== null) ? [] : ['run_id does not match the result'];
  },
  error() { return []; },
};

// The totals of one answer add up (the same rules the samples are held to).
export const sumProblems = (part, data) => SUMS[part](data) ?? [];

export function checkPart(contract, part) {
  const p = [];
  const s = contract.schemas[part];
  if (!s || s.$schema !== DRAFT || !s.$id) p.push('the schema is not draft 2020-12 with an id');
  if (!s) return p;
  p.push(...textProblems(contract, part));
  const samples = contract.samples[part] || {};
  for (const n of NEED[part]) if (!samples[n]) p.push(`sample ${n} is missing`);
  const seen = new Set();
  for (const [n, d] of Object.entries(samples)) {
    for (const e of validate(contract, part, d)) p.push(`sample ${n}: ${e}`);
    if (!d.contract_version) p.push(`sample ${n}: no contract version`);
    for (const e of (SUMS[part](d) ?? [])) p.push(`sample ${n}: ${e}`);
    dataPaths(d, '', seen);
  }
  for (const f of schemaPaths(contract, part)) if (!seen.has(f)) p.push(`field ${f} has no sample`);
  for (const f of contract.facts.facts.filter((x) => x.schema === part)) if (!schemaPaths(contract, part).has(f.field)) p.push(`fact ${f.id}: no schema field ${f.field}`);
  return p;
}

// Checks of the facts list as a whole: every screen has facts, and each fact names a part of the contract.
export function checkFacts(contract) {
  const p = [];
  const facts = contract.facts.facts;
  for (const s of SCREENS) if (!facts.some((f) => f.screen === s)) p.push(`screen ${s} has no facts`);
  for (const f of facts) {
    if (!SCREENS.includes(f.screen)) p.push(`fact ${f.id}: unknown screen`);
    if (!PARTS.includes(f.schema)) p.push(`fact ${f.id}: unknown schema ${f.schema}`);
  }
  if (new Set(facts.map((f) => f.id)).size !== facts.length) p.push('a fact id is used twice');
  const text = JSON.stringify(contract);
  if (/activity/i.test(text)) p.push('the contract names the private activity log');
  return p;
}

// Runs a named check from the command line: prints each problem, exits 1 on any, else prints `okText`.
export function runMain(metaUrl, runCheck, okText) {
  if (process.argv[1] !== fileURLToPath(metaUrl)) return;
  const name = process.argv[2] || '';
  const problems = runCheck(name);
  for (const p of problems) console.error(`${name}: ${p}`);
  if (problems.length) process.exit(1);
  console.log(`${name}: ${okText}`);
}
