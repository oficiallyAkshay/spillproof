import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { mk } from './helpers.mjs';
import { publish, compare, listFolder } from '../site/live.mjs';

// A small server that keeps each PUT file in memory and serves it back on GET.
function store() {
  const files = new Map();
  const server = http.createServer((req, res) => {
    if (req.method === 'PUT') {
      const parts = [];
      req.on('data', (d) => parts.push(d));
      req.on('end', () => { files.set(req.url, Buffer.concat(parts)); res.writeHead(201).end(); });
    } else if (files.has(req.url)) res.writeHead(200).end(files.get(req.url));
    else res.writeHead(404).end();
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r({ server, files, url: `http://127.0.0.1:${server.address().port}/site` })));
}

function sample(index = '<h1>one</h1>') {
  const dir = mk('live-');
  fs.mkdirSync(path.join(dir, 'img'));
  fs.writeFileSync(path.join(dir, 'index.html'), index);
  fs.writeFileSync(path.join(dir, 'img', 'a.svg'), '<svg/>');
  return dir;
}

test('a published sample folder matches its list, and a changed file is named', async () => {
  const { server, files, url } = await store();
  try {
    const dir = sample();
    const list = listFolder(dir, url);
    assert.deepEqual(Object.keys(list.files), ['img/a.svg', 'index.html']);
    assert.deepEqual(await publish(dir, url), ['img/a.svg', 'index.html']);
    assert.equal(files.size, 2);
    assert.deepEqual(await compare(list), { ok: true, changed: [], missing: [] });

    await publish(sample('<h1>two</h1>'), url);
    assert.deepEqual(await compare(list), { ok: false, changed: ['index.html'], missing: [] });

    files.delete('/site/img/a.svg');
    assert.deepEqual(await compare(list), { ok: false, changed: ['index.html'], missing: ['img/a.svg'] });
  } finally { server.close(); }
});

test('a refused publish names the file', async () => {
  const fetchImpl = async () => ({ ok: false, status: 403 });
  await assert.rejects(publish(sample(), 'http://x.invalid', { fetchImpl, token: 't' }), /img\/a\.svg refused: status 403/);
});
