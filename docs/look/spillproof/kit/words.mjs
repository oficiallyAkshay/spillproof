/* Plain words for contract values. Words only: no number is made here. */
export const REASON = {
  no_record: "No check has run yet",
  not_checked: "Not checked yet",
  unreadable: "Cannot be read",
  engine_unavailable: "The engine did not answer",
  check_running: "A check is running",
};
export const KIND = {
  key: "Key or token", address: "Private address", file: "File that should stay private",
  old_history: "Old commit", private_word: "Private word", repo_name: "Private repository name", contact: "Contact detail",
};
export const STEP = {
  remove_from_tree: "Remove the file", rewrite_history: "Rewrite the history", rotate_secret: "Replace the secret",
  rerun_check: "Check again", grant_read_access: "Allow reading",
};
export const STATE = { clear: "Clear", leak_open: "Leak open", not_checked: "Not checked", unreadable: "Cannot be read" };
export const OUTCOME = { leaks_found: "Found a leak", clear: "Clear", failed: "Failed", stopped: "Stopped", running: "Running" };
export const SCOPE = { full_check: "All repositories", one_repository: "One repository", push_screen: "Before a push", all_public: "All public repositories" };
export const w = (table, key) => (key == null ? "" : table[key] || String(key).replace(/_/g, " "));

/* time words from a contract time or duration; formatting only */
export function ago(ms) {
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d >= 1) return d + (d === 1 ? " day" : " days");
  if (h >= 1) return h + (h === 1 ? " hour" : " hours");
  if (m >= 1) return m + (m === 1 ? " minute" : " minutes");
  return "under a minute";
}
export function dur(ms) {
  if (ms < 1000) return "under a second";
  const s = Math.round(ms / 1000);
  return s < 60 ? s + " s" : Math.floor(s / 60) + " min " + (s % 60) + " s";
}
export const day = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const hour = (iso) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
