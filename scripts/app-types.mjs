// Writes the data types of the app from the schemas of contract/. None is typed by hand.
//   node scripts/app-types.mjs          writes app/Sources/SpillproofKit/Contract.swift
//   node scripts/app-types.mjs --check  fails when that file is not what the schemas give now
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PARTS, loadContract } from './contract-lib.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const TYPES_FILE = 'app/Sources/SpillproofKit/Contract.swift';
const RESERVED = new Set(['default', 'case', 'in', 'is', 'as', 'self', 'Type', 'Self', 'init', 'class', 'struct', 'enum', 'func', 'let', 'var', 'true', 'false', 'nil']);

const words = (s) => s.split(/[^A-Za-z0-9]+/).filter(Boolean);
const pascal = (s) => words(s).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const camel = (s) => { const p = pascal(s); return p[0].toLowerCase() + p.slice(1); };
const ident = (s) => (RESERVED.has(s) ? `\`${s}\`` : s);
const q = (s) => JSON.stringify(s);

// The command line of each part (contract/commands.json), as the table the app builds its arguments from.
function commandLines(commands) {
  const dict = (o) => (Object.keys(o).length ? `[${Object.entries(o).map(([k, v]) => `${q(k)}: ${q(v)}`).join(', ')}]` : '[:]');
  return [
    '/// The command line of each part, from contract/commands.json.',
    'public enum EngineCommand {',
    `    public static let program = ${q(commands.program)}`,
    `    public static let prefix: [String] = [${commands.prefix.map(q).join(', ')}]`,
    `    public static let words: [String: String] = [${Object.entries(commands.parts).map(([k, v]) => `${q(k)}: ${q(v.word)}`).join(', ')}]`,
    '    public static let flags: [String: [String: String]] = [',
    ...Object.entries(commands.parts).map(([k, v]) => `        ${q(k)}: ${dict(v.flags)},`),
    '    ]',
    '}',
    '',
  ];
}

export function generate(contract = loadContract()) {
  const { schemas } = contract;
  const decls = new Map(); // swift name -> lines
  const order = [];
  const add = (name, lines) => { if (!decls.has(name)) { decls.set(name, lines); order.push(name); } };

  const resolve = (node, file) => {
    let n = node;
    let f = file;
    let key = null;
    let local = false;
    while (n && n.$ref) {
      const [name, frag] = n.$ref.split('#');
      if (name) f = name.replace(/\.schema\.json$/, '');
      const parts = frag.split('/').slice(1);
      key = parts[parts.length - 1];
      local = f !== 'common';
      n = parts.reduce((o, k) => o[k], schemas[f]);
    }
    return { node: n, file: f, key, name: key ? (local ? pascal(f) : '') + pascal(key) : null };
  };

  const isNull = (n) => n && n.const === null;
  const isObj = (n) => n.type === 'object' || n.properties;

  // The Swift type of a node. `hint` names a type that has no name of its own.
  const typeOf = (node, file, hint) => {
    const r = resolve(node, file);
    if (!r.node) throw new Error(`unresolved ${JSON.stringify(node)} in ${file}`);
    const n = r.node;
    const name = r.name || hint;
    if (n.oneOf && n.oneOf.length === 2 && n.oneOf.some((b) => isNull(b))) {
      const other = n.oneOf.find((b) => !isNull(b));
      return `${typeOf(other, r.file, name)}?`;
    }
    if (n.type === 'array' && !n.items) {
      add('Empty', ['/// An item of a list the contract keeps empty.', 'public struct Empty: Codable, Equatable, Sendable {}']);
      return '[Empty]';
    }
    if (n.type === 'array') return `[${typeOf(n.items, r.file, `${name}Item`)}]`;
    if (n.enum) {
      add(name, enumLines(name, n.enum));
      return name;
    }
    if (n.oneOf) {
      add(name, oneOfLines(name, n.oneOf, r.file));
      return name;
    }
    if (isObj(n)) {
      add(name, structLines(name, n, r.file));
      return name;
    }
    const base = n.type === 'integer' ? 'Int' : n.type === 'string' ? 'String' : null;
    if (!base) throw new Error(`the schema of ${name} has a shape the app types do not read`);
    if (r.key) { add(name, [`public typealias ${name} = ${base}`]); return name; }
    return base;
  };

  const enumLines = (name, values) => [
    `public enum ${name}: String, Codable, Equatable, Sendable, CaseIterable {`,
    ...values.map((v) => `    case ${ident(camel(v))} = ${q(v)}`),
    '}',
  ];

  // Fields of an object: stored ones, and fixed ones the decoder checks.
  const fieldsOf = (n, file, name) => Object.entries(n.properties || {}).map(([key, sub]) => {
    const r = resolve(sub, file).node;
    if (r.const === null) return { key, prop: camel(key), fixed: 'null' };
    if (r.const !== undefined) return { key, prop: camel(key), fixed: typeof r.const === 'number' ? 'int' : 'string', value: r.const };
    const optional = !(n.required || []).includes(key);
    return { key, prop: camel(key), type: typeOf(sub, file, name + pascal(key)) + (optional ? '?' : ''), optional };
  });

  const structLines = (name, n, file) => {
    const fields = fieldsOf(n, file, name);
    const stored = fields.filter((f) => !f.fixed || f.fixed === 'string' || f.fixed === 'int');
    const L = [`public struct ${name}: Codable, Equatable, Sendable {`];
    for (const f of stored) L.push(`    public let ${ident(f.prop)}: ${f.type || (f.fixed === 'int' ? 'Int' : 'String')}`);
    L.push('', `    public init(${stored.map((f) => `${ident(f.prop)}: ${f.type || (f.fixed === 'int' ? 'Int' : 'String')}`).join(', ')}) {`);
    for (const f of stored) L.push(`        self.${f.prop} = ${f.prop}`);
    L.push('    }', '', '    enum CodingKeys: String, CodingKey {');
    for (const f of fields) L.push(`        case ${ident(f.prop)} = ${q(f.key)}`);
    L.push('    }', '', '    public init(from decoder: Decoder) throws {', '        let c = try decoder.container(keyedBy: CodingKeys.self)');
    for (const f of fields) {
      const k = `.${ident(f.prop)}`;
      const bad = (what) => `throw DecodingError.dataCorruptedError(forKey: ${k}, in: c, debugDescription: ${q(`${f.key} is not ${what}`)})`;
      if (f.fixed === 'null') L.push(`        guard try c.decodeNil(forKey: ${k}) else { ${bad('null')} }`);
      else if (f.fixed === 'string') L.push(`        let ${f.prop}Fixed = try c.decode(String.self, forKey: ${k})`, `        guard ${f.prop}Fixed == ${q(f.value)} else { ${bad(`the fixed value ${f.value}`)} }`, `        ${ident(f.prop)} = ${f.prop}Fixed`);
      else if (f.fixed === 'int') L.push(`        let ${f.prop}Fixed = try c.decode(Int.self, forKey: ${k})`, `        guard ${f.prop}Fixed == ${f.value} else { ${bad(`the fixed value ${f.value}`)} }`, `        ${ident(f.prop)} = ${f.prop}Fixed`);
      else if (f.optional) L.push(`        ${ident(f.prop)} = try c.decodeIfPresent(${f.type.slice(0, -1)}.self, forKey: ${k})`);
      else if (f.type.endsWith('?')) L.push(`        ${ident(f.prop)} = try c.decode(${f.type}.self, forKey: ${k})`);
      else L.push(`        ${ident(f.prop)} = try c.decode(${f.type}.self, forKey: ${k})`);
    }
    L.push('    }', '', '    public func encode(to encoder: Encoder) throws {', '        var c = encoder.container(keyedBy: CodingKeys.self)');
    for (const f of fields) {
      const k = `.${ident(f.prop)}`;
      if (f.fixed === 'null') L.push(`        try c.encodeNil(forKey: ${k})`);
      else L.push(`        try c.encode(${ident(f.prop)}, forKey: ${k})`);
    }
    L.push('    }', '}');
    return L;
  };

  // A choice between shapes: one case for each, named by its fixed word, or "known" and "unknown".
  const oneOfLines = (name, branches, file) => {
    const cases = branches.map((b, i) => {
      const r = resolve(b, file);
      const props = r.node.properties || {};
      const fixedString = Object.entries(props).map(([k, v]) => [k, resolve(v, r.file).node]).find(([, v]) => typeof v.const === 'string');
      const nulls = Object.keys(props).filter((k) => resolve(props[k], r.file).node.const === null);
      let cname;
      if (fixedString && !r.node.oneOf) cname = camel(fixedString[1].const);
      else if (r.key && !isObj(r.node)) cname = camel(r.key);
      else if (r.key && !nulls.length) cname = camel(r.key);
      else cname = nulls.some((k) => k === 'unknown_reason') ? 'known' : 'unknown';
      const type = typeOf(b, file, name + pascal(cname));
      return { cname, type, i };
    });
    const seen = new Set();
    for (const c of cases) { if (seen.has(c.cname)) throw new Error(`${name} has two cases called ${c.cname}`); seen.add(c.cname); }
    const L = [`public enum ${name}: Codable, Equatable, Sendable {`];
    for (const c of cases) L.push(`    case ${ident(c.cname)}(${c.type})`);
    L.push('', '    public init(from decoder: Decoder) throws {');
    for (const c of cases) L.push(`        if let v = try? ${c.type}(from: decoder) { self = .${ident(c.cname)}(v); return }`);
    L.push(`        throw DecodingError.dataCorrupted(DecodingError.Context(codingPath: decoder.codingPath, debugDescription: ${q(`not a shape of ${name}`)}))`, '    }', '', '    public func encode(to encoder: Encoder) throws {', '        switch self {');
    for (const c of cases) L.push(`        case .${ident(c.cname)}(let v): try v.encode(to: encoder)`);
    L.push('        }', '    }', '}');
    return L;
  };

  // The shared names first, then each part.
  for (const key of Object.keys(schemas.common.$defs)) typeOf({ $ref: `common.schema.json#/$defs/${key}` }, 'common', pascal(key));
  for (const part of PARTS) {
    const root = schemas[part];
    if (isObj(root)) typeOf(root, part, root.title === 'error' ? 'ErrorAnswer' : pascal(root.title));
    else for (const key of Object.keys(root.$defs || {})) typeOf({ $ref: `#/$defs/${key}` }, part, pascal(key));
  }
  const out = [
    '// Generated by scripts/app-types.mjs from the schemas of contract/. Do not edit: run `node scripts/app-types.mjs`.',
    'import Foundation',
    '',
  ];
  for (const name of order) out.push(...decls.get(name), '');
  out.push(...commandLines(contract.commands));
  return out.join('\n').replace(/\n+$/, '\n');
}

export function checkTypes(root = ROOT) {
  const want = generate(loadContract(path.join(root, 'contract')));
  const file = path.join(root, TYPES_FILE);
  const have = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  return have === want ? [] : [`${TYPES_FILE} is out of date: run node scripts/app-types.mjs`];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--check') {
    const problems = checkTypes();
    for (const p of problems) console.error(p);
    if (problems.length) process.exit(1);
    console.log('app types are current');
  } else {
    const file = path.join(ROOT, TYPES_FILE);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, generate());
    console.log(`wrote ${TYPES_FILE}`);
  }
}
