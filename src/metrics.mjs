// Anonymous totals, off unless the person says yes. Two events only: `installed` (once, at setup) and `daily` (at most once a day).
// Each event holds a fresh random id that is never kept, a day-only timestamp, the version, the system and (daily) four totals.
// No install id, user id, machine id, address, place, repository, rule, path, word or exact time. Nothing here opens a connection:
// the one file that does is metrics-send.mjs, started in the background with the event on its standard input.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROOT } from './selfcheck.mjs';

// A project of its own, with a key that can only write. Empty until that project exists: with no key nothing is sent.
export const PROJECT_KEY = '';
export const ENDPOINT = 'https://us.i.posthog.com/capture/';

export const EVENT_KEYS = ['api_key', 'event', 'distinct_id', 'timestamp', 'properties'];
const BASE_PROPS = ['$process_person_profile', '$geoip_disable', 'version', 'system'];
export const PROPS = { installed: BASE_PROPS, daily: [...BASE_PROPS, 'runs', 'finds', 'fixed', 'open_leaks'] };
export const SYSTEMS = ['mac', 'linux'];

const isCount = (n) => Number.isInteger(n) && n >= 0;
// null when the event holds exactly the listed fields with the right shapes, else the first fault.
export function eventFault(ev) {
  if (!ev || typeof ev !== 'object' || Array.isArray(ev)) return 'not an object';
  for (const k of Object.keys(ev)) if (!EVENT_KEYS.includes(k)) return `field ${k} is not on the list`;
  for (const k of EVENT_KEYS) if (!(k in ev)) return `field ${k} is missing`;
  if (!PROPS[ev.event]) return 'unknown event';
  if (!ev.properties || typeof ev.properties !== 'object') return 'properties missing';
  for (const k of Object.keys(ev.properties)) if (!PROPS[ev.event].includes(k)) return `property ${k} is not on the list`;
  for (const k of PROPS[ev.event]) if (!(k in ev.properties)) return `property ${k} is missing`;
  const p = ev.properties;
  if (p.$process_person_profile !== false || p.$geoip_disable !== true) return 'person profile or place not switched off';
  if (!SYSTEMS.includes(p.system)) return 'system must be mac or linux';
  if (!/^\d+\.\d+\.\d+$/.test(p.version)) return 'version shape';
  if (!/^\d{4}-\d{2}-\d{2}T00:00:00Z$/.test(ev.timestamp)) return 'timestamp must be the day only';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(ev.distinct_id)) return 'id must be a random uuid';
  if (ev.event === 'daily') for (const k of ['runs', 'finds', 'fixed', 'open_leaks']) if (!isCount(p[k])) return `${k} must be a count`;
  return null;
}

export const systemName = (platform = process.platform) => ({ darwin: 'mac', linux: 'linux' })[platform] || null;
export const versionOf = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const dayOf = (d) => d.toISOString().slice(0, 10);

// A new random id for every event, never stored, so two events cannot be joined.
export function buildEvent(name, { totals, now = new Date(), platform = process.platform, version = versionOf(), key = PROJECT_KEY, id = crypto.randomUUID() } = {}) {
  const properties = { $process_person_profile: false, $geoip_disable: true, version, system: systemName(platform) };
  if (name === 'daily') Object.assign(properties, { runs: totals.runs, finds: totals.finds, fixed: totals.fixed, open_leaks: totals.open_leaks });
  return { api_key: key, event: name, distinct_id: id, timestamp: `${dayOf(now)}T00:00:00Z`, properties };
}

// ---- the choice ----
export const stateDir = (env = process.env) => path.join(env.HOME || os.homedir(), '.spillproof');
const choiceFile = (env) => path.join(stateDir(env), 'metrics.json');
export function readChoice(env = process.env) {
  try { const c = JSON.parse(fs.readFileSync(choiceFile(env), 'utf8')); return { choice: c.choice === 'on' || c.choice === 'off' ? c.choice : null, lastDay: typeof c.lastDay === 'string' ? c.lastDay : '', lastSent: typeof c.lastSent === 'string' ? c.lastSent : '' }; } catch { return { choice: null, lastDay: '', lastSent: '' }; }
}
function writeChoice(env, c) { fs.mkdirSync(stateDir(env), { recursive: true }); fs.writeFileSync(choiceFile(env), JSON.stringify(c) + '\n'); }
export const setChoice = (choice, env = process.env) => writeChoice(env, { ...readChoice(env), choice });

// Sending is allowed only on an explicit yes, outside CI, with DO_NOT_TRACK unset, on a Mac or Linux, and with a project key.
export function blockedBy(env = process.env, { platform = process.platform, key = PROJECT_KEY } = {}) {
  const dnt = String(env.DO_NOT_TRACK || '').toLowerCase();
  if (dnt && dnt !== '0' && dnt !== 'false') return 'DO_NOT_TRACK';
  if (env.CI || env.GITHUB_ACTIONS) return 'CI';
  if (readChoice(env).choice !== 'on') return 'off';
  if (!systemName(platform)) return 'system';
  if (!key) return 'no project key';
  return null;
}

// ---- the totals, from the local record ----
// activity.jsonl, one JSON line per check: {"v","at","machine","repository","public","step","agent","result","ms","finds":[{"id","rule","state","fixedBy"}]}
// Only `at` and the `state` of each find are read here. Days before today and after the last day sent are totalled.
// runs = lines; finds = finds in state new; fixed = finds in state fixed; open leaks = a level: finds still new or open in the last line of the last day.
export function totalsFrom(text, { after = '', before }) {
  let runs = 0, finds = 0, fixed = 0, open = 0, last = '';
  for (const line of String(text).split('\n')) {
    let r; try { r = JSON.parse(line); } catch { continue; }
    if (!r || typeof r.at !== 'string') continue;
    const day = r.at.slice(0, 10);
    if (!(day > after && day < before)) continue;
    runs += 1;
    const list = Array.isArray(r.finds) ? r.finds.filter((f) => f && typeof f === 'object') : [];
    const n = (...states) => list.filter((f) => states.includes(f.state)).length;
    finds += n('new'); fixed += n('fixed');
    if (day >= last) { open = n('new', 'open'); last = day; }
  }
  return { totals: { runs, finds, fixed, open_leaks: open }, lastDay: last };
}

// ---- sending: a detached process, a short limit, silence ----
const SENDER = path.join(path.dirname(fileURLToPath(import.meta.url)), 'metrics-send.mjs');
export function startSend(ev) {
  if (eventFault(ev)) return false;
  try {
    const child = spawn(process.execPath, [SENDER], { detached: true, stdio: ['pipe', 'ignore', 'ignore'], env: {} });
    child.on('error', () => {});
    child.stdin.on('error', () => {});
    child.stdin.end(JSON.stringify(ev));
    child.unref();
    return true;
  } catch { return false; }
}

// Called when a command ends. Returns the event it started to send, or null. Never throws.
export function maybeSendDaily({ env = process.env, now = new Date(), platform = process.platform, send = startSend, key = PROJECT_KEY } = {}) {
  try {
    if (blockedBy(env, { platform, key })) return null;
    const st = readChoice(env);
    const today = dayOf(now);
    if (st.lastSent === today) return null;
    const { totals, lastDay } = totalsFrom(fs.readFileSync(path.join(stateDir(env), 'activity.jsonl'), 'utf8'), { after: st.lastDay, before: today });
    if (!totals.runs) return null;
    const ev = buildEvent('daily', { totals, now, platform, key });
    writeChoice(env, { ...st, lastSent: today, lastDay: dayOf(new Date(Date.parse(today) - 86400000)) });
    return send(ev) ? ev : null;
  } catch { return null; }
}

export function maybeSendInstalled({ env = process.env, now = new Date(), platform = process.platform, send = startSend, key = PROJECT_KEY } = {}) {
  try {
    if (blockedBy(env, { platform, key })) return null;
    const ev = buildEvent('installed', { now, platform, key });
    return send(ev) ? ev : null;
  } catch { return null; }
}

// ---- words ----
export function exampleText() {
  const sample = (n, extra) => JSON.stringify(buildEvent(n, { totals: { runs: 3, finds: 2, fixed: 1, open_leaks: 1 }, key: '<write-only project key>', id: '<new random id>', ...extra }), null, 2);
  return `installed, sent once:\n${sample('installed')}\ndaily, sent at most once a day:\n${sample('daily')}`;
}
export const ASK = `Spillproof can send anonymous totals: how many installs, runs, finds, fixed finds and open leaks.
Nothing links to you: no install id, user id or machine id (each event gets a new random id that is not kept), no address, place, repository, rule, path, word or exact time.
The price: totals only, never a count of active people. This stays off unless you say yes. Turn it off at any time with: spillproof --metrics off (or set DO_NOT_TRACK=1). CI never sends.
`;
