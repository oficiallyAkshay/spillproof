// Puts a named folder live and checks the live files against the approved list.
//   node site/live.mjs publish <folder> <target-url>   sends each file of the folder to <target-url>/<path> with PUT
//   node site/live.mjs list <folder> <url> [out.json]  writes the list { url, files: { path: sha256 } } of a folder
//   node site/live.mjs compare [list.json]             fetches each listed file from the list's url and names each file
//                                                      that is missing or differs (default list: docs/look/site-approved.json)
// A publish token, when the target needs one, is read from the environment variable SITE_PUBLISH_TOKEN and is never printed.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

// Every file of a folder, as sorted posix paths below it.
export function walk(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, base));
    else if (e.isFile()) out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out.sort();
}

export function listFolder(dir, url) {
  const files = {};
  for (const f of walk(dir)) files[f] = sha(fs.readFileSync(path.join(dir, f)));
  return { url, files };
}

const join = (url, file) => `${url.replace(/\/+$/, '')}/${file.split('/').map(encodeURIComponent).join('/')}`;

export async function publish(dir, target, { token = process.env.SITE_PUBLISH_TOKEN, fetchImpl = fetch } = {}) {
  const sent = [];
  for (const f of walk(dir)) {
    const headers = { 'content-type': 'application/octet-stream' };
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await fetchImpl(join(target, f), { method: 'PUT', headers, body: fs.readFileSync(path.join(dir, f)) });
    if (!res.ok) throw new Error(`publish of ${f} refused: status ${res.status}`);
    sent.push(f);
  }
  return sent;
}

// Compares each listed file with the live one. Returns { ok, changed, missing }, each a list of file paths.
export async function compare(list, { fetchImpl = fetch } = {}) {
  const changed = [];
  const missing = [];
  for (const [f, want] of Object.entries(list.files).sort()) {
    let res;
    try { res = await fetchImpl(join(list.url, f)); } catch { missing.push(f); continue; }
    if (!res.ok) { missing.push(f); continue; }
    if (sha(Buffer.from(await res.arrayBuffer())) !== want) changed.push(f);
  }
  return { ok: !changed.length && !missing.length, changed, missing };
}

async function main([cmd, a, b, c]) {
  if (cmd === 'publish' && a && b) { const sent = await publish(a, b); console.log(`published ${sent.length} files to ${b}`); return 0; }
  if (cmd === 'list' && a && b) {
    const text = `${JSON.stringify(listFolder(a, b), null, 2)}\n`;
    if (c) fs.writeFileSync(c, text); else process.stdout.write(text);
    return 0;
  }
  if (cmd === 'compare') {
    const file = a || fileURLToPath(new URL('../docs/look/site-approved.json', import.meta.url));
    const r = await compare(JSON.parse(fs.readFileSync(file, 'utf8')));
    for (const f of r.changed) console.log(`changed: ${f}`);
    for (const f of r.missing) console.log(`missing: ${f}`);
    console.log(r.ok ? 'live site matches the approved files' : 'live site differs from the approved files');
    return r.ok ? 0 : 1;
  }
  console.error('usage: live.mjs publish <folder> <target-url> | list <folder> <url> [out.json] | compare [list.json]');
  return 2;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
