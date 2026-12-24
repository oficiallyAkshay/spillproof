// The planted leaks of the suite. Nothing here is stored as a sample: every fake key, token, address, path
// and private word is put together while the test runs, from parts that no rule matches, and written into a
// temporary folder that is removed when the process ends. A test or the self-check asks for the folder with
// plantRoot() and reads the same layout the stored samples once had.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { writeWordlist } from '../src/wordlist.mjs';

// Built values, shared with the tests that look for them in output.
export const AWS_ID = ['AKIA', 'Q7ZXKD4MWPLN3RTB'].join('');
const AWS_SECRET = ['wJ9kQz3VbN7mXr2LpT5yHc8D', 'fG1sAe6UoI4uYxKt'].join('');
export const TOKEN = ['ghp', '_', 'Zq8Lm2Xv5Rt9Kb3Nw7Yc1Hd4Fs6Gj0PaE2Uo'].join('');
export const KEY_HEAD = ['MIIBOgIBAAJBAKj', '34'].join('');
export const MADEUP = ['madeup-mail', 'com'].join('.');
export const PRIVATE_WORD = ['zqxfake', 'privateword'].join('');
export const ipOf = (...octets) => octets.join('.');
export const homeOf = (user, ...rest) => ['', 'Users', user, ...rest].join('/');
export const winHomeOf = (user, ...rest) => ['C:', 'Users', user, ...rest].join('\\');
const BEGIN = (kind) => ['-----BEGIN', kind, 'KEY-----'].join(' ');
const END = (kind) => ['-----END', kind, 'KEY-----'].join(' ');
const MARK = (rule, why) => ['spillproof', 'allow'].join('-') + ` ${rule}${why ? `: ${why}` : ''}`;

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) { const t = Buffer.from(type, 'latin1'); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, c]); }
function png(text) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2;
  const parts = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr)];
  for (const [k, v] of Object.entries(text)) parts.push(chunk('tEXt', Buffer.from(`${k}\0${v}`, 'latin1')));
  parts.push(chunk('IDAT', zlib.deflateSync(Buffer.from([0, 120, 120, 120]))), chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

// relative path -> text or buffer
const LEAKS = {
  '01-aws-key': { expect: ['aws-access-token'], files: {
    'src/cloud.mjs': `// FAKE synthetic AWS-style credentials for the leak gate fixture. Not real.\nexport const FAKE_AWS_ACCESS_KEY_ID = '${AWS_ID}';\nexport const FAKE_AWS_SECRET_ACCESS_KEY = '${AWS_SECRET}';\n`,
  } },
  '02-config-token': { expect: ['github-pat'], files: {
    'config/settings.json': `{\n  "_note": "FAKE synthetic token for the leak gate fixture. Not real.",\n  "github_token": "${TOKEN}"\n}\n`,
  } },
  '03-private-key': { expect: ['private-key'], files: {
    'docs/FAKE-key-note.md': ['FAKE synthetic private key block for the leak gate fixture. Not a real key.', '', BEGIN('RSA PRIVATE'),
      `${KEY_HEAD}GkxFhD90vcNLYLInFEX6Ppy1tPf9Cnzj4p4WGeKLs1Pt8Qu`,
      'KUpRKfFLfRYC9AIKjbJTWit+CqvjWYzvQwECAwEAAQJAIJLixBy2qpFoS4DSmoEm',
      'o3qGy0t6z09AIJtH+5OeRV1be+N4cDYJKffGzDa88vQENZiRm0GRq6a+HPGQMd2k',
      'TQIhAKMSvzIBnni7ot/OSie2TmJLY4SwTQAevXysE2RbFDYdAiEBCUEaRQnMnbp7',
      '9mxDXDf6AU0cN/RPBjb9qSHDcWZHGzUCIG2Es59z8ugGrDY+pxLQnwfotadxd+Uy',
      END('RSA PRIVATE'), ''].join('\n'),
  } },
  '04-home-path': { expect: ['private-path'], files: {
    'docs/setup.md': `# Setup (FAKE fixture)\n\nRun the build from ${homeOf('fakeperson-fixture', 'projects', 'demo')} before testing.\n`,
  } },
  '05-identity': { expect: ['identity'], identity: { name: 'Fake Person FAKE', email: `fake.person.fake@${['example', 'invalid'].join('.')}` }, files: {
    'src/hello.mjs': 'export const hello = () => "hello";\n',
  } },
  '06-env-file': { expect: ['secret-file'], files: {
    ['.' + 'env']: '# FAKE synthetic env file for the leak gate fixture. Not real.\nFAKE_SERVICE_NAME=demo\n',
  } },
  '07-image-metadata': { expect: ['image-metadata'], files: {
    'images/avatar.png': png({ Author: 'Fake Author FAKE', Software: 'FakeEditor FAKE 0.0' }),
  } },
  '08-wordlist-hit': { expect: ['private-word'], files: {
    'docs/notes.md': `# Notes (FAKE fixture)\n\nThe codename ${PRIVATE_WORD} appears here on purpose; it is a synthetic token present only in the TEST word list.\n`,
  } },
  '09-disallowed-location': { expect: ['disallowed-dir'], files: {
    'clients/fake-export.json': '{"_note":"FAKE synthetic client export for the leak gate fixture.","rows":[]}\n',
  } },
};

const A2 = {
  'pass/dotenv-name': {
    'src/redact.mjs': '// A second extension hiding behind a dotenv name (".env.local") still counts as a secret file.\nexport const SECRET_NAMES = [\'.env.local\', \'secrets.pem.bak\'];\n',
  },
  'plant/11-private-path-in-code': {
    'src/paths.mjs': `// FAKE planted leak: a personal path in a non-test file; the allow marker must be ignored here.\nexport const ROOT = '${homeOf('zed.person', 'projects', 'app')}'; // ${MARK('private-path', 'trying to hide a real path in code')}\n`,
    'test/paths.test.mjs': `// FAKE: marker with no reason, and a marker naming a different rule; neither may allow the path.\nexport const X = '${homeOf('zed.person', 'a')}'; // ${MARK('private-path')}\nexport const Y = '${homeOf('zed.person', 'b')}'; // ${MARK('hostname', 'names the wrong rule for this line')}\n`,
  },
  'plant/12-wordlist-hit-in-code': {
    'src/app.mjs': `// FAKE planted leak: the synthetic codename ${PRIVATE_WORD} (TEST word list only) in code.\nexport const NAME = '${PRIVATE_WORD}'; // ${MARK('private-word', 'trying to hide a word-list hit')}\n`,
    'test/app.test.mjs': `// ${PRIVATE_WORD} ${MARK('private-word', 'marker is not honored for the word list, even in test files')}\nexport const NAME = '${PRIVATE_WORD}'; // ${MARK('private-word', 'not honored here either')}\n`,
  },
};

const winPath = `export const P = "${winHomeOf('alice.smith', 'Documents', 'plan').replace(/\\/g, '\\\\')}";\n`;
const J2B_FILE = `// FAKE: same path shape in a non-allowed file\n${winPath}`;
const J2B = {
  'plant/paths-in-former-waiver-files': { 'src/paths.ts': J2B_FILE, 'test/hook-redact.test.ts': J2B_FILE, 'test/mod.test.ts': J2B_FILE },
};

// The three leaks of the stranger's repository, laid over the stored clean repository of fixtures/stranger/repo.
const STRANGER_LEAKS = {
  'README.md': '# tidepool\n\nA small command line tool that prints tide tables.\n\nBuilt for the Quillfeather billing team.\n',
  'src/index.js': `import { MIRROR } from './mirrors.js';\n\n// Where the tables are cached.\nconst CACHE = '${homeOf('tessaly', 'Library', 'Caches', 'tidepool')}';\n\nconsole.log(\`tables from \${MIRROR}, cached in \${CACHE}\`);\n`,
  'src/mirrors.js': `// The public mirror of the tide tables.\n\nexport const MIRROR = 'http://${ipOf(10, 42, 7, 19)}:8080/tables';\n`,
};

const put = (base, files) => {
  for (const [rel, data] of Object.entries(files)) { const f = path.join(base, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); }
};

// Layout: leaks/<name>/{expect.json, identity.json?, tree/}, a2/<kind>/<name>/, j2b/<kind>/<name>/, stranger/leaks/, test-wordlist.hashes
export function buildPlants(dir) {
  for (const [name, p] of Object.entries(LEAKS)) {
    const base = path.join(dir, 'leaks', name);
    put(base, { 'expect.json': `${JSON.stringify({ expect: p.expect })}\n`, ...(p.identity ? { 'identity.json': `${JSON.stringify(p.identity)}\n` } : {}) });
    put(path.join(base, 'tree'), p.files);
  }
  for (const [set, trees] of [['a2', A2], ['j2b', J2B]]) for (const [rel, files] of Object.entries(trees)) put(path.join(dir, set, rel), files);
  put(path.join(dir, 'stranger', 'leaks'), STRANGER_LEAKS);
  // The TEST word list holds the hash of one synthetic token only.
  writeWordlist(path.join(dir, 'test-wordlist.hashes'), '00112233445566778899aabbccddeeff', [PRIVATE_WORD]);
  return dir;
}

let root = null;
// One folder for the process, made on first use and removed when the process ends.
export function plantRoot() {
  if (root) return root;
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-plants-'));
  process.on('exit', () => { try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* the folder is gone already */ } });
  return buildPlants(root);
}
