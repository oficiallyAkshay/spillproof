// One named check of the contract between the app and the engine: its schema, its samples and its facts.
//   node scripts/contract.mjs contract-status   (contract-repositories, contract-runs, contract-rules, contract-report, contract-actions, contract-error)
import { PARTS, loadContract, checkPart, checkFacts, runMain } from './contract-lib.mjs';

export function runCheck(name) {
  const part = name.replace(/^contract-/, '');
  if (!name.startsWith('contract-') || !PARTS.includes(part)) return [`unknown check ${name}`];
  const c = loadContract();
  return [...checkPart(c, part), ...checkFacts(c)];
}

runMain(import.meta.url, runCheck, 'schema, samples and facts agree');
