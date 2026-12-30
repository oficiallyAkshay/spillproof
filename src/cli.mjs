// One command-line fault path for every tool: the tool's name, the fault, the usage line, exit 2.
import { parseArgs } from 'node:util';

export function usageFail(name, msg, usage) {
  console.error(`${name}: ${msg}${usage ? `\n${usage}` : ''}`);
  process.exit(2);
}

// parseArgs, with Node's second sentence ("To specify a positional argument ...") cut from the fault.
export function parseCli(name, usage, config) {
  try { return parseArgs(config); } catch (e) { return usageFail(name, e.message.split(/\.\s/)[0].replace(/\.$/, ''), usage); }
}

// An error the command line reports as one line and exit 2 (a settings or policy file it cannot use), never as a stack trace or a finding.
export const configFault = (message) => Object.assign(new Error(message), { configFault: true });
