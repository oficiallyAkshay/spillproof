// Release disk images and archives: a property read in bundled code is no host name, a placeholder user is no home folder,
// and a real private host or home path in the same files is still found. Every name is put together while the test runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { checkAsset } from '../src/asset.mjs';
import { zipOf, tarOf } from './matrix.mjs';

const dot = (...p) => p.join('.');
const env = { ...process.env, PATH: process.env.PATH };
const rules = (name, buf) => checkAsset(`asset:${name}`, name, buf, env, undefined).findings.map((f) => f.rule);

function makeDmg(body) {
  const mish = Buffer.alloc(204 + 80); mish.write('mish', 0, 'latin1'); mish.writeUInt32BE(2, 200);
  const sectors = Math.ceil(body.length / 512); const padded = Buffer.concat([body, Buffer.alloc(sectors * 512 - body.length)]);
  mish.writeUInt32BE(1, 204); mish.writeBigUInt64BE(BigInt(sectors), 204 + 16); mish.writeBigUInt64BE(0n, 204 + 24); mish.writeBigUInt64BE(BigInt(padded.length), 204 + 32);
  mish.writeUInt32BE(0xffffffff, 244);
  const xml = Buffer.from(`<plist><dict><key>resource-fork</key><dict><key>blkx</key><array><dict><key>Data</key><data>${mish.toString('base64')}</data></dict></array></dict></dict></plist>`);
  const koly = Buffer.alloc(512); koly.write('koly', 0, 'latin1'); koly.writeBigUInt64BE(BigInt(padded.length), 216); koly.writeBigUInt64BE(BigInt(xml.length), 224);
  return Buffer.concat([padded, xml, koly]);
}

const reads = `const n = t.${'local'} ? a : b; return (e.${'local'}?y:z)(e) + v.${'internal'} + w.${'lan'};\n`;
const realHost = `const h = '${dot('db', 'railway', 'internal')}';\n`;
const realHome = `const p = '${['', 'Users', 'zedfake', 'work'].join('/')}';\n`;
const placeholderHome = `const p = '${['', 'Users', 'sample', 'work'].join('/')}';\n`;
const isHost = (x) => x === 'hostname' || x === 'hostname-in-code';

test('disk image: property reads in its scripts and a placeholder home folder are not found', () => {
  const r = rules('App.dmg', makeDmg(Buffer.from(reads + placeholderHome)));
  assert.deepEqual(r.filter((x) => isHost(x) || x === 'private-path'), []);
});

test('disk image: a quoted private host and a real home folder are still found', () => {
  const r = rules('App.dmg', makeDmg(Buffer.from(realHost + realHome)));
  assert.ok(r.includes('hostname-in-code'), r.join());
  assert.ok(r.includes('private-path'), r.join());
});

test('archives: property reads in a script file are not found, a quoted private host is', () => {
  for (const [name, wrap] of [['a.zip', zipOf], ['a.tgz', (f) => zlib.gzipSync(tarOf(f))]]) {
    assert.deepEqual(rules(name, wrap([['d/x.js', reads]])).filter(isHost), [], name);
    assert.ok(rules(name, wrap([['d/x.js', realHost]])).includes('hostname-in-code'), name);
    assert.ok(rules(name, wrap([['d/x.txt', `printer ${dot('office', 'local')}\n`]])).includes('hostname'), name);
  }
});

test('disk image: a host in an XML value is still found', () => {
  assert.ok(rules('App.dmg', makeDmg(Buffer.from(`<string>${dot('nas', 'lan')}</string>\n`))).includes('hostname-in-code'));
});
