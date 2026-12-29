// One named check of the contract between the app and the engine: its schema, its samples and its facts.
//   node scripts/contract.mjs contract-status   (contract-repositories, contract-runs, contract-rules, contract-report, contract-actions, contract-error)
import { fileURLToPath } from 'node:url';
import { PARTS, loadContract, checkPart, checkFacts } from './contract-lib.mjs';

export function runCheck(name) {
  const part = name.replace(/^contract-/, '');
  if (!name.startsWith('contract-') || !PARTS.includes(part)) return [`unknown check ${name}`];
  const c = loadContract();
  return [...checkPart(c, part), ...checkFacts(c)];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const name = process.argv[2] || '';
  const problems = runCheck(name);
  for (const p of problems) console.error(`${name}: ${p}`);
  if (problems.length) process.exit(1);
  console.log(`${name}: schema, samples and facts agree`);
}
