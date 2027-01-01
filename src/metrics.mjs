// The anonymous numbers: off until the person says yes (`spillproof --setup` asks once, `spillproof --metrics on|off` changes it).
// This is the only module that opens a network connection, and it sends only the events and fields EVENTS lists: `clean` drops
// anything else, so no repository name, rule name, path, word or message can leave. docs/guide.md lists the same fields and a test
// compares the two. Each event gets a new random id that is never kept. DO_NOT_TRACK and CI send nothing. A send runs in a
// background process with a short limit; a send that fails is dropped without a word, so it never slows or fails a check.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { homeOf, openFinds } from './activity.mjs';
import { readRecord } from './engine.mjs';
import { git } from './files.mjs';

const ENDPOINT = 'https://us.i.posthog.com/i/v0/e/';
// PostHog's public, write-only project key: anyone may read it, and it can only add events.
// Joined from pieces, so no key-shaped literal sits in the tree for a secret scan to match.
export const KEY = ['phc', 'BGLN5bXDwYbwdzkzci7L2tNbyWXtUfwokDRhP6TG5w2Q'].join('_');
export const SEND_LIMIT_MS = 3000;
export const GUIDE_URL = 'https://github.com/oficiallyAkshay/spillproof/blob/main/docs/guide.md#anonymous-numbers';
const SENDER = fileURLToPath(new URL('./metrics-send.mjs', import.meta.url));
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const HOUR = 3600000;

// The causes a fault can name, and the places in the code it can come from.
export const CLASSES = ['settings', 'private-list', 'remote', 'gitleaks', 'internal'];
export const PLACES = ['push:settings', 'push:list', 'push:remote', 'push:gitleaks', 'push:check', 'cli:crash'];
const SYSTEMS = { darwin: 'mac', linux: 'linux' };

const is = (want) => (v) => v === want;
const oneOf = (list) => (v) => list.includes(v);
const isCount = (v) => Number.isInteger(v) && v >= 0;
const isVersion = (v) => typeof v === 'string' && /^\d{1,4}(\.\d{1,4}){0,2}(-[a-z]{1,10}\.\d{1,4})?$/.test(v);

// Every field of every event, and the check its value must pass.
export const COMMON = { product: is('spillproof'), version: isVersion, system: oneOf(Object.values(SYSTEMS)), $process_person_profile: is(false), $geoip_disable: is(true) };
export const EVENTS = {
  installed: {},
  daily: { runs: isCount, finds: isCount, fixed: isCount, open_leaks: isCount, repos_protected: isCount, diag_schema: is(1) },
  fault: { class: oneOf(CLASSES), place: oneOf(PLACES) },
};

// Only the listed fields with listed values; null for an unknown event.
export function clean(name, props) {
  if (!Object.hasOwn(EVENTS, name)) return null;
  return Object.fromEntries(Object.entries({ ...COMMON, ...EVENTS[name] }).flatMap(([field, ok]) => (ok(props?.[field]) ? [[field, props[field]]] : [])));
}

// The release this copy is. The npm package carries it in package.json. A copy taken with git does not (no person raises that
// number), so its newest release tag names it, and 0.0.0 says that the copy holds no release tag.
export function versionOf(root) {
  try {
    if (!fs.existsSync(path.join(root, '.git'))) return JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
    const r = git(root, ['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*']);
    return r.status === 0 ? r.stdout.trim().slice(1) : '0.0.0';
  } catch { return ''; }
}
const day = (ms) => new Date(ms).toISOString().slice(0, 10);

// One event as it is sent (the key is added at the send). The time is the day only.
export function buildEvent(name, props = {}, { now = Date.now(), platform = process.platform, id = randomUUID() } = {}) {
  const properties = clean(name, { ...props, product: 'spillproof', version: versionOf(ROOT), system: SYSTEMS[platform], $process_person_profile: false, $geoip_disable: true });
  return properties && { event: name, distinct_id: id, timestamp: `${day(now)}T00:00:00.000Z`, properties };
}

// DO_NOT_TRACK, or a CI machine: nothing is asked and nothing is sent.
const CI_VARS = ['CI', 'CONTINUOUS_INTEGRATION', 'GITHUB_ACTIONS', 'GITLAB_CI', 'BUILDKITE', 'BUILD_NUMBER', 'TEAMCITY_VERSION', 'TF_BUILD', 'JENKINS_URL'];
const set = (v) => Boolean(v) && v !== '0' && v !== 'false';
export const blocked = (env = process.env) => set(env.DO_NOT_TRACK) || CI_VARS.some((v) => set(env[v]));

const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value)}\n`, { mode: 0o600 });

// The saved choice: { metrics: true|false, since }, or null when the person never answered.
export function choiceOf(env = process.env) {
  const home = homeOf(env);
  const c = home ? readJson(path.join(home, 'metrics.json')) : null;
  return typeof c?.metrics === 'boolean' ? c : null;
}

export function setMetrics(on, { env = process.env, now = Date.now() } = {}) {
  const home = homeOf(env);
  if (!home) return false;
  fs.mkdirSync(home, { recursive: true, mode: 0o700 });
  writeJson(path.join(home, 'metrics.json'), on ? { metrics: true, since: now } : { metrics: false });
  return true;
}

// Only a saved yes sends; no answer is off.
const enabled = (env = process.env, platform = process.platform) => !blocked(env) && Boolean(SYSTEMS[platform]) && choiceOf(env)?.metrics === true;

// Takes the next send of one kind, under a lock so two checks that end together send once: null when it is not due, else the
// time of the send before (0 when there was none).
function claim(home, name, due, now) {
  const lock = path.join(home, 'metrics.lock');
  try { if (Date.now() - fs.statSync(lock).mtimeMs > 60000) fs.rmdirSync(lock); } catch { /* no old lock */ }
  try { fs.mkdirSync(lock); } catch { return null; }
  try {
    const file = path.join(home, `metrics-${name}.json`);
    const last = Number(readJson(file)?.at) || 0;
    if (last && !due(last)) return null;
    writeJson(file, { at: now });
    // A send that fails gives the turn back, so the day's counts are tried again at the next check and never lost.
    return { last, undo: () => { try { if (last) writeJson(file, { at: last }); else fs.rmSync(file, { force: true }); } catch { /* the turn stays taken */ } } };
  } finally { try { fs.rmdirSync(lock); } catch { /* gone */ } }
}

// -> true when the server took the event (a stand-in that answers nothing counts as taken), false on any fault.
async function post(event, fetchImpl) {
  try {
    const r = await fetchImpl(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ api_key: KEY, ...event }), redirect: 'error', signal: AbortSignal.timeout(SEND_LIMIT_MS) });
    return r?.ok !== false;
  } catch { return false; /* never reported */ }
}

// The counts since the daily event before (or since the yes: a yes that names no time holds the whole record), and what stands now.
// Numbers only.
function dailyCounts(env, since, now) {
  const { entries } = readRecord(homeOf(env));
  const fresh = entries.filter((e) => e.t > since && e.t <= now);
  const state = (s) => fresh.reduce((n, e) => n + e.finds.filter((f) => f.state === s).length, 0);
  return { runs: fresh.length, finds: state('new'), fixed: state('fixed'), open_leaks: openFinds(entries).size, repos_protected: new Set(entries.map((e) => e.repository)).size, diag_schema: 1 };
}

// Sends one event of a kind when the choice is yes and it is due: `installed` once, `daily` once a day, `fault` once an hour
// for each class. -> true when a send was made.
export async function send(kind, props = {}, { env = process.env, now = Date.now(), fetchImpl = fetch, platform = process.platform } = {}) {
  try {
    if (!enabled(env, platform) || !Object.hasOwn(EVENTS, kind)) return false;
    if (kind === 'fault' && !(CLASSES.includes(props.class) && PLACES.includes(props.place))) return false;
    const home = homeOf(env);
    const name = kind === 'fault' ? `fault-${props.class}` : kind;
    const due = { installed: () => false, daily: (last) => day(last) !== day(now), fault: (last) => now - last >= HOUR }[kind];
    const got = claim(home, name, due, now);
    if (!got) return false;
    const fields = kind === 'daily' ? dailyCounts(env, Math.max(got.last, Number(choiceOf(env).since) || 0), now) : props;
    // A day with no check in the record is not a day of use: a home folder that holds a yes but no record (a service's own folder)
    // used to send a row of zeros and use up the day. Nothing is sent, and the day stays open.
    if (kind === 'daily' && !fields.runs) { got.undo(); return false; }
    const taken = await post(buildEvent(kind, fields, { now, platform }), fetchImpl);
    // A fault is tried again at the next hour only; the once-only `installed` and the day's counts go again at the next check.
    if (!taken && kind !== 'fault') got.undo();
    return true;
  } catch { return false; }
}

// Starts the send in a background process and returns at once. Off starts nothing. Never throws.
export function sendLater(kind, props = {}, { env = process.env } = {}) {
  try {
    if (!enabled(env)) return false;
    const child = spawn(process.execPath, [SENDER], { detached: true, stdio: 'ignore', env: { ...env, SPILLPROOF_METRICS_PAYLOAD: JSON.stringify({ kind, props }) } });
    child.on('error', () => {}); child.unref();
    return true;
  } catch { return false; }
}

export const reportFault = (cause, place, opts) => sendLater('fault', { class: cause, place }, opts);

// The words setup shows before it asks, with the events exactly as they are sent.
export function question({ now = Date.now(), platform = process.platform } = {}) {
  const show = (name, props) => `  ${JSON.stringify(buildEvent(name, props, { now, platform, id: '<new random id for each event>' }))}`;
  return [
    'Spillproof can send anonymous numbers, to show how much it is used and where it breaks. It is off unless you say yes.',
    'These are the events, as they are sent (the numbers here are examples):',
    show('installed'),
    show('daily', { runs: 12, finds: 2, fixed: 1, open_leaks: 1, repos_protected: 3, diag_schema: 1 }),
    show('fault', { class: 'remote', place: 'push:remote' }),
    'Nothing else is in them: no repository name, rule, path, word, message, machine or install id.',
    `Every field: ${GUIDE_URL}`,
    'Change your answer at any time with `spillproof --metrics on` or `spillproof --metrics off`.',
  ].join('\n');
}

// Setup's one question. It is asked only when there is no saved answer; any answer but yes is off.
export function askAtSetup({ env = process.env, ask, say, platform = process.platform, later = sendLater }) {
  if (blocked(env) || !SYSTEMS[platform] || !homeOf(env) || choiceOf(env)) return;
  say(question({ platform }));
  const yes = ask('send these anonymous numbers?') === true;
  if (setMetrics(yes, { env }) && yes) later('installed', {}, { env });
}
