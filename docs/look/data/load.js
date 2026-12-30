/* Which contract sample each state reads. Every number on a page comes from these samples through the contract fields. */
import { sample, STATE } from "../tide/shared/app.js";
const HOME = { full: ["full", "full"], thin: ["thin", "thin"], empty: ["empty", "empty"], "all-clear": ["all-clear", "all-clear"], "leak-open": ["leak-open", "leak-open"], "no-record": ["no-record", "empty"], "unread-repo": ["all-clear", "all-clear"], "check-running": ["full", "full"], light: ["full", "full"], dark: ["full", "full"] };
const REPO = { full: "full", thin: "thin", empty: "empty", "all-clear": "all-clear", "leak-open": "leak-open", "no-record": "no-record", "unread-repo": "unreadable-repo", "check-running": "full", light: "full", dark: "full" };
const RULES = { thin: "thin", "no-list": "no-list" };
const CHECK = { "before-first": ["actions", "join-empty-response", "no-record"], running: ["report", "no-record", "full"], "unread-repo": ["report", "unreadable-repo", "unreadable-repo"], done: ["report", "all-clear", "all-clear"], failed: ["report", "failed", "full"], light: ["report", "full", "full"], dark: ["report", "full", "full"] };
const MENU = { "all-clear": "all-clear", "leak-open": "leak-open", "no-record": "no-record", "check-running": "all-clear", "unread-repo": "all-clear", light: "leak-open", dark: "leak-open" };
export async function loadHome() {
  const [sn, rn] = HOME[STATE] ?? HOME.full;
  const [st, runs, repos, rules] = await Promise.all([sample("status", sn), sample("runs", rn), sample("repositories", REPO[STATE] ?? "full"), sample("rules", "full")]);
  const prog = STATE === "check-running" ? await sample("report", "no-record") : null;
  return { st, runs, repos, rules, prog };
}
export async function loadRepos() {
  const [st, repos, rules] = await Promise.all([sample("status", (HOME[STATE] ?? HOME.full)[0]), sample("repositories", REPO[STATE] ?? "full"), sample("rules", "full")]);
  const prog = STATE === "check-running" ? await sample("report", "no-record") : null;
  return { st, repos, rules, prog };
}
export async function loadRules() {
  const [rules, repos] = await Promise.all([sample("rules", RULES[STATE] ?? "full"), sample("repositories", "full")]);
  return { rules, repos };
}
export async function loadCheck() {
  const c = CHECK[STATE] ?? CHECK["before-first"];
  const [report, repos] = await Promise.all([sample(c[0], c[1]), sample("repositories", c[2])]);
  return { report, repos, kind: c[0] };
}
export async function loadMenu() {
  const [st, repos] = await Promise.all([sample("status", MENU[STATE] ?? "leak-open"), sample("repositories", STATE === "unread-repo" ? "unreadable-repo" : MENU[STATE] === "no-record" ? "no-record" : STATE === "all-clear" ? "all-clear" : "full")]);
  const rep = STATE === "check-running" ? await sample("report", "no-record") : STATE === "unread-repo" ? await sample("report", "unreadable-repo") : null;
  return { st, repos, rep };
}
