/* Tide: every number and word is read from /contract/samples through the fields listed in /contract/facts.json. */
const C = "/contract/samples/";
const get = async (p) => { const r = await fetch(p); if (!r.ok) throw new Error(p); return r.json(); };
export const sample = (part, name) => get(`${C}${part}/${name}.json`);
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const WORDS = {
  kind: { key: "Key or token", file: "Forbidden file", address: "Private address", contact: "Contact detail", private_word: "Private word", repo_name: "Private repository name", old_history: "Older commit" },
  step: { rotate_secret: "Rotate the secret", remove_from_tree: "Remove it from the files", rewrite_history: "Rewrite history", rerun_check: "Run the check again" },
  state: { clear: "Clear", leak_open: "Leak open", not_checked: "Not checked yet", unreadable: "Not read" },
  why: { no_record: "No record yet", check_running: "A check is running", not_checked: "Not checked yet", unreadable: "Could not be read", unknown: "Not known" },
  outcome: { clear: "Clear", leaks_found: "Leaks found", running: "Running", failed: "Failed", stopped: "Stopped" },
  scope: { full_check: "All repositories", one_repository: "One repository", all_public: "All public repositories" },
};
export const W = WORDS;
const SH = { clear: '<circle cx="8" cy="8" r="6" fill="currentColor"/>', leak_open: '<path d="M8 1.5 15 14H1z" fill="currentColor"/>', not_checked: '<circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/>', unreadable: '<rect x="2.5" y="2.5" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11 11 5" stroke="currentColor" stroke-width="2"/>', running: '<g class="spin"><path d="M8 2a6 6 0 1 0 6 6" fill="none" stroke="currentColor" stroke-width="2"/></g>', failed: '<path d="M3 3l10 10M13 3 3 13" stroke="currentColor" stroke-width="2.5"/>' };
export const mark = (s, text) => `<span class="mark" data-s="${s}"><svg viewBox="0 0 16 16" aria-hidden="true">${SH[s] ?? SH.not_checked}</svg>${esc(text ?? WORDS.state[s] ?? s)}</span>`;
const nf = new Intl.NumberFormat("en-US");
export const n = (v) => (v == null ? "Not known" : nf.format(v));
const dt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" });
export const date = (iso) => (iso ? dt.format(new Date(iso)) + " UTC" : "Not known");
export const day = (iso) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(iso));
export const dur = (ms) => (ms == null ? "Not known" : ms < 1000 ? `${ms} ms` : ms < 60000 ? `${Math.round(ms / 100) / 10} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`);
export const age = (ms) => (ms < 3600000 ? "under 1 hour" : ms < 86400000 ? (h => `${h} ${h === 1 ? "hour" : "hours"}`)(Math.floor(ms / 3600000)) : (d => `${d} ${d === 1 ? "day" : "days"}`)(Math.floor(ms / 86400000)));
const unk = (o, fallback = "Not known") => (o?.value != null ? o.value : null) ?? fallback;

const q = new URLSearchParams(location.search);
export const STATE = q.get("state") || "";
/* every state is drawn in light unless its name is dark, so the system colour setting never makes two states the same */
document.documentElement.dataset.theme = STATE === "dark" ? "dark" : "light";

const APPEAR = STATE === "light" || STATE === "dark" ? `<span>Appearance: ${STATE === "dark" ? "Dark" : "Light"}</span>` : "";
/* The window of a Mac app: title bar with the three window buttons, then the content. */
export const macFrame = (inner, center = "Spillproof") => { document.body.classList.add("has-mac"); return `<div class="mac"><div class="mac-title"><span class="wb" aria-hidden="true"><i data-c="r"></i><i data-c="y"></i><i data-c="g"></i></span><span class="mac-name">${esc(center)}</span></div>${inner}</div>`; };
/* The menu bar item and its panel, drawn on a desktop. */
export const desktop = (item, panel) => { document.body.classList.add("has-desk"); document.getElementById("root").innerHTML = `<div class="desk"><div class="menubar"><span class="ap" aria-hidden="true"></span><b>Spillproof</b><span class="mn">File</span><span class="mn">Edit</span><span class="mn">View</span><span class="sp"></span><button class="mitem" aria-label="Spillproof status" aria-expanded="true">${item}</button><span>${APPEAR}Sat 9:30 AM</span></div><div class="stage"><div class="panel" role="dialog" aria-label="Spillproof"><i class="arrow" aria-hidden="true"></i>${panel}</div></div></div>`; };
export function shell(screen, title, badge, endHtml, body) {
  const nav = (id, label, href) => `<a href="${href}?state=${esc(STATE)}" ${screen === id ? 'aria-current="page"' : ""}>${label}${id === "home" && badge ? `<span class="badge" aria-label="${badge} open">${badge}</span>` : ""}</a>`;
  document.getElementById("root").innerHTML = macFrame(`<div class="app"><nav class="side" aria-label="Sections"><h3>Watch</h3>${nav("home", "Home", "../home/")}${nav("repositories", "Repositories", "../repositories/")}${nav("rules", "Rules", "../rules/")}<h3>Check</h3>${nav("check-all", "Check all now", "../check-all/")}</nav>
  <div class="main"><header class="bar"><h1>${esc(title)}</h1><div class="end">${endHtml}${APPEAR}</div></header><main class="content">${body}</main></div></div>`);
  installTips();
  document.querySelectorAll("table").forEach((t) => { const h = [...t.querySelectorAll("thead th")].map((x) => x.textContent); t.querySelectorAll("tbody tr").forEach((r) => [...r.children].forEach((c, i) => c.setAttribute("data-l", h[i] ?? ""))); });
}
export function installTips() {
  let tip;
  const show = (el, x, y) => { tip ??= Object.assign(document.createElement("div"), { className: "tip", role: "tooltip" }); tip.innerHTML = el.dataset.tip; document.body.append(tip); tip.style.left = Math.min(x + 12, innerWidth - 270) + "px"; tip.style.top = y + 12 + "px"; };
  const hide = () => tip?.remove();
  document.addEventListener("mousemove", (e) => { const el = e.target.closest?.("[data-tip]"); el ? show(el, e.clientX, e.clientY) : hide(); });
  document.addEventListener("focusin", (e) => { const el = e.target.closest?.("[data-tip]"); if (el) { const r = el.getBoundingClientRect(); show(el, r.left, r.bottom); } });
  document.addEventListener("focusout", hide);
}
const fig = (label, v, note, o = {}) => `<div class="fig ${o.lead ? "lead" : ""} ${v == null ? "unk" : ""}" ${o.tone ? `data-t="${o.tone}"` : ""}><div class="l">${esc(label)}</div><div class="v num">${n(v)}</div>${note ? `<div class="n">${esc(note)}</div>` : ""}</div>`;
const leakRow = (l) => `<div class="leak" role="listitem"><span class="mono">${esc(l.repository)}</span><span>${esc(W.kind[l.kind] ?? l.kind)} <span class="age">open ${esc(age(l.age_ms))}</span></span><span class="step">${esc(W.step[l.next_step] ?? l.next_step)}</span></div>`;

/* ---- the Tide chart: one time axis, one mark per run ---- */
const y0n = () => Math.sign(0);
function chart(runs) {
  if (!runs.length) return `<div class="empty">No runs in this range yet.</div>`;
  const phone = innerWidth <= 720, N = runs.length, W_ = phone ? 360 : 900, H = 240, L = 36, R = 12, T = 28, B = 48;
  const base = Math.min(...runs.map((r) => r.finds.total ?? 0), y0n()), slot = (W_ - L - R) / N, bw = Math.min(56, slot * 0.6);
  const max = Math.max(1, ...runs.map((r) => r.finds.total ?? 0));
  const y = (v) => H - B - (v / max) * (H - B - T);
  const every = Math.ceil(N / (phone ? 5 : 12));
  const cols = runs.map((r, i) => {
    const cx = L + slot * (i + 0.5), v = r.finds.total ?? 0, o = r.outcome, y0 = y(0);
    const tip = `<b>${esc(date(r.started_at))}</b><br>${esc(W.outcome[o])}, ${esc(W.scope[r.scope])}<br>Repositories: ${n(r.repositories_checked.value)}<br>Finds: ${n(r.finds.total)}`;
    const bar = o === "leaks_found" ? `<rect x="${cx - bw / 2}" y="${y(v)}" width="${bw}" height="${y0 - y(v)}" rx="3" fill="var(--leak)"/><text x="${cx}" y="${y(v) - 6}" text-anchor="middle">${n(v)}</text>`
      : o === "running" ? `<rect x="${cx - bw / 2}" y="${y0 - 28}" width="${bw}" height="28" rx="3" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>`
      : o === "failed" ? `<rect x="${cx - bw / 2}" y="${y0 - 28}" width="${bw}" height="28" rx="3" fill="none" stroke="var(--leak)" stroke-width="2"/><path d="M${cx - 6} ${y0 - 20}l12 12M${cx + 6} ${y0 - 20}l-12 12" stroke="var(--leak)" stroke-width="2"/>`
      : `<rect x="${cx - bw / 2}" y="${y0 - 6}" width="${bw}" height="6" rx="2" fill="var(--ok)"/><text x="${cx}" y="${y0 - 12}" text-anchor="middle">${n(v)}</text>`;
    const lab = i % every === 0 || i === N - 1 ? `<text x="${cx}" y="${H - 28}" text-anchor="middle">${esc(day(r.started_at))}</text>` : "";
    return `<g tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(date(r.started_at) + ", " + W.outcome[o] + ", " + n(r.finds.total) + " finds")}">${bar}${lab}<rect class="halo" x="${cx - slot / 2}" y="${T}" width="${slot}" height="${H - B - T}" fill="transparent"/></g>`;
  }).join("");
  return `<div class="wrap"><svg class="chart" viewBox="0 0 ${W_} ${H}" role="img" aria-label="One column per run, oldest at left; the height is the finds in that run"><line class="grid" x1="${L}" x2="${W_ - R}" y1="${y(0)}" y2="${y(0)}"/><line class="grid" x1="${L}" x2="${W_ - R}" y1="${y(max)}" y2="${y(max)}"/><text x="${L - 6}" y="${y(0) + 4}" text-anchor="end">${base}</text><text x="${L - 6}" y="${y(max) + 4}" text-anchor="end">${max}</text>${cols}<text x="${L}" y="${H - 6}">Oldest run</text><text x="${W_ - R}" y="${H - 6}" text-anchor="end">Newest run</text></svg></div>
  <div class="legend"><span>One column per run, oldest to newest. Height: finds in that run. Red: leaks found. Green: clear. Dashed: running. Crossed: failed.</span></div>`;
}

const S_HOME = { full: ["full", "full"], thin: ["thin", "thin"], empty: ["empty", "empty"], "all-clear": ["all-clear", "all-clear"], "leak-open": ["leak-open", "leak-open"], "no-record": ["no-record", "empty"], "unread-repo": ["all-clear", "all-clear"], "check-running": ["full", "full"], light: ["full", "full"], dark: ["full", "full"] };

export async function overview() {
  const [sn, rn] = S_HOME[STATE] ?? S_HOME.full;
  const [st, runs] = await Promise.all([sample("status", sn), sample("runs", rn)]);
  const rp = await sample("repositories", S_REPO[STATE] ?? "full");
  const repos = STATE === "unread-repo" ? await sample("repositories", "unreadable-repo") : null;
  const prog = STATE === "check-running" ? await sample("report", "no-record") : null;
  const t = st.totals, open = st.open_leaks, lk = st.leaking_now.state;
  const runList = [...runs.runs].sort((a, b) => a.started_at.localeCompare(b.started_at));
  const running = runList.some((r) => r.outcome === "running");
  const unread = repos ? repos.repositories.filter((r) => r.state === "unreadable") : [];
  let banner;
  if (lk === "yes") banner = `<section class="banner leak"><div class="body"><div class="t">${mark("leak_open", `${n(t.open_now)} ${t.open_now === 1 ? "leak" : "leaks"} open now`)}</div><div role="list" style="display:grid;gap:8px">${open.map(leakRow).join("")}</div></div></section>`;
  else if (lk === "unknown") banner = `<section class="banner warn"><div class="body"><div class="t">${mark("not_checked", "Not known")}</div><div>${esc(W.why[st.leaking_now.unknown_reason] ?? "")}. Run Check all now to find out.</div></div><a class="btn primary" href="../check-all/?state=before-first">Check all now</a></section>`;
  else if (unread.length) banner = `<section class="banner warn"><div class="body"><div class="t">${mark("unreadable", `No leak in what was read, ${n(unread.length)} not read`)}</div><div class="mono">${esc(unread.map((r) => r.name).join(", "))} could not be read. Make it readable, then check again.</div></div></section>`;
  else banner = `<section class="banner"><div class="body"><div class="t">${mark("clear", "All clear")}</div><div class="sub">No leak is open in any repository you watch.</div></div></section>`;
  const progLine = prog ? `<div class="num">${n(prog.repositories_checked)} of ${n(prog.repositories_total)} repositories done</div><div class="bar-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${prog.repositories_total}" aria-valuenow="${prog.repositories_checked}"><i style="width:${(prog.repositories_checked / prog.repositories_total) * 100}%"></i></div>` : "";
  const runBanner = running ? `<section class="banner info"><div class="body"><div class="t">${mark("running", "A check is running")}</div><div class="sub">Started ${esc(date(runList.find((r) => r.outcome === "running").started_at))}.</div>${progLine}</div></section>` : "";
  const figs = `<div class="figs">${fig("Open now", t.open_now, "Leaks still open", { lead: true, tone: t.open_now ? "leak" : "" })}${fig("Repositories watched", rp.totals.repositories, "Spillproof reads each one")}${fig("Runs", t.runs, "In this range")}${fig("Leaks found", t.leaks_found, "In this range")}${fig("Fixed", t.fixed, "Leaks closed in this range")}</div><div class="sub">${t.runs == null ? esc(W.why[t.unknown_reason] ?? "") : `Totals for ${esc(day(st.range.from))} to ${esc(day(st.range.to))}.`}</div>`;
  const max = Math.max(1, ...t.by_kind.map((k) => k.count));
  const kinds = t.by_kind.length ? `<div class="kinds">${t.by_kind.map((k) => `<span>${esc(W.kind[k.kind] ?? k.kind)}</span><span class="tr"><div class="b" style="width:${(k.count / max) * 100}%"></div></span><span class="num">${n(k.count)}</span>`).join("")}</div>` : `<div class="empty">${t.leaks_found === 0 ? "Nothing was found in this range." : "No finds to show."}</div>`;
  const rows = [...runs.runs].map((r) => `<tr class="${r.outcome === "leaks_found" ? "lk" : ""}"><td>${esc(date(r.started_at))}</td><td>${esc(W.scope[r.scope])}</td><td>${mark(r.outcome === "leaks_found" ? "leak_open" : r.outcome === "clear" ? "clear" : r.outcome === "failed" ? "failed" : r.outcome === "running" ? "running" : "not_checked", W.outcome[r.outcome])}</td><td class="r num">${n(r.repositories_checked.value)}</td><td class="r num">${n(r.finds.total)}</td><td class="r num">${esc(r.duration_ms.value == null ? W.why[r.duration_ms.unknown_reason] : dur(r.duration_ms.value))}</td></tr>`).join("");
  const hist = runs.runs.length ? `<div class="wrap"><table><thead><tr><th>Started</th><th>Covered</th><th>Result</th><th class="r">Repositories</th><th class="r">Found</th><th class="r">Took</th></tr></thead><tbody>${rows}</tbody></table></div><div class="sub">Showing ${n(runs.runs.length)} of ${n(runs.page.total)} runs.</div>` : `<div class="empty">No runs yet. Run Check all now to start the record.</div>`;
  const btn = running ? `<span class="btn primary" aria-disabled="true">${mark("running", "Checking")}</span>` : `<a class="btn primary" href="../check-all/?state=before-first">Check all now</a>`;
  shell("home", "Home", t.open_now || 0, `<span>Updated ${esc(date(st.generated_at))}</span>${btn}`,
    `${runBanner}${banner}<section aria-label="Totals">${figs}</section><section><div class="head"><h2>Runs and finds over time</h2></div>${chart(runList)}</section><section><div class="head"><h2>What was found</h2><span class="sub">By kind, same range</span></div>${kinds}</section><section><h2>Run history</h2>${hist}</section>`);
}

const S_REPO = { full: "full", thin: "thin", empty: "empty", "all-clear": "all-clear", "leak-open": "leak-open", "no-record": "no-record", "unread-repo": "unreadable-repo", "check-running": "full", light: "full", dark: "full" };
export async function repositories() {
  const rp = await sample("repositories", S_REPO[STATE] ?? "full");
  const rep = STATE === "check-running" ? await sample("report", "no-record") : null;
  const order = { leak_open: 0, unreadable: 1, not_checked: 2, clear: 3 };
  const list = [...rp.repositories].sort((a, b) => order[a.state] - order[b.state]);
  const open = rp.totals.by_state.find((s) => s.state === "leak_open")?.count ?? 0;
  const prog = rep ? `<section class="banner info"><div class="body"><div class="t">${mark("running", "A check is running")}</div><div>${n(rep.repositories_checked)} of ${n(rep.repositories_total)} repositories done</div><div class="bar-prog"><i style="width:${(rep.repositories_checked / rep.repositories_total) * 100}%"></i></div></div></section>` : "";
  const sum = `<div class="figs">${rp.totals.by_state.map((s) => fig(W.state[s.state], s.count, "", { tone: s.state === "leak_open" && s.count ? "leak" : "" })).join("")}${fig("Repositories", rp.totals.repositories, "Watched")}</div>`;
  const rows = list.map((r) => `<tr class="${r.state === "leak_open" ? "lk" : r.state === "unreadable" ? "un" : ""}" tabindex="0" data-tip="${esc(`<b class="mono">${r.name}</b><br>${W.state[r.state]}<br>Last check: ${date(r.last_check.value)}`)}"><td class="mono">${esc(r.name)}</td><td>${mark(r.state)}</td><td>${r.last_check.value ? esc(date(r.last_check.value)) : esc(W.why[r.last_check.unknown_reason])}</td><td class="r num">${r.finds.total == null ? esc(W.why[r.finds.unknown_reason]) : n(r.finds.total)}</td><td>${esc(r.finds.by_kind.map((k) => `${W.kind[k.kind]} ${k.count}`).join(", ") || "None")}</td></tr>`).join("");
  const table = list.length ? `<div class="wrap"><table><thead><tr><th>Repository</th><th>State now</th><th>Last check</th><th class="r">Finds</th><th>Kinds</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="empty">No repositories are watched yet.</div>`;
  const unread = list.filter((r) => r.state === "unreadable");
  const note = unread.length ? `<section class="banner warn"><div class="body"><div class="t">${mark("unreadable", `${n(unread.length)} not read`)}</div><div class="mono">${esc(unread.map((r) => r.name).join(", "))}: ${esc(W.why.unreadable)}. No leak was seen in what was read.</div></div></section>` : "";
  shell("repositories", "Repositories", open, `<span>Updated ${esc(date(rp.generated_at))}</span><a class="btn primary" href="../check-all/?state=before-first">Check all now</a>`, `${prog}${note}${sum}<section><h2>Each repository, worst first</h2>${table}</section>`);
}

export async function rules() {
  const r = await sample("rules", { thin: "thin", "no-list": "no-list" }[STATE] ?? "full");
  const pl = r.private_list;
  const lab = pl.state === "in_use" ? "Private list in use" : pl.state === "not_in_use" ? "Private list not in use" : "Private list not known";
  const banner = pl.state === "in_use" ? "" : `<section class="banner warn"><div class="body"><div class="t">${mark("unreadable", lab)}</div><div>${pl.state === "not_in_use" ? "Checks for your private words are off." : esc(W.why[pl.unknown_reason] ?? "Not known")}</div></div></section>`;
  const rows = r.checks.map((c) => `<div class="rule"><b>${esc(W.kind[c.id] ?? c.id)}</b><span>${esc(c.text)}</span>${c.id === "private_word" && pl.state === "in_use" ? `<span class="flag" data-tip="Words shown: none. Only the fact that the list is used.">Private list in use</span>` : "<span></span>"}</div>`).join("");
  shell("rules", "Rules", 0, `<span>Updated ${esc(date(r.generated_at))}</span>`, `${banner}<section><div class="head"><h2>What Spillproof checks</h2><span class="sub">${n(r.checks.length)} checks. No private word is ever shown.</span></div>${rows}</section>`);
}

const S_CA = { "before-first": ["actions", "join-empty-response", "repositories", "no-record"], running: ["report", "no-record", "repositories", "full"], "unread-repo": ["report", "unreadable-repo", "repositories", "unreadable-repo"], done: ["report", "all-clear"], failed: ["report", "failed", "repositories", "full"], light: ["report", "full"], dark: ["report", "full"] };
export async function checkAll() {
  const cfg = S_CA[STATE] ?? S_CA["before-first"];
  const a = await sample(cfg[0], cfg[1]);
  const rp = cfg[2] ? await sample(cfg[2], cfg[3]) : null;
  const names = rp ? rp.repositories.map((x) => x.name) : [];
  let head, body = "", btn = `<a class="btn primary" href="?state=running">Check all now</a>`;
  if (cfg[0] === "actions") head = `<section class="banner"><div class="body"><div class="t">${mark("not_checked", "No check has run yet")}</div><div>Check all now reads every public repository on this Mac, a few at a time.</div></div></section>`;
  else {
    const r = a, done = r.repositories_checked, total = r.repositories_total;
    if (r.state === "running") { head = `<section class="banner info"><div class="body"><div class="t">${mark("running", "Checking")}</div><div class="num">${n(done)} of ${n(total)} repositories done. Started ${esc(date(r.started_at))}.</div><div class="bar-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${(done / total) * 100}%"></i></div></div></section>`; btn = `<a class="btn" href="?state=done">Stop check</a>`; body = `<div class="wrap"><table><thead><tr><th>Repository</th><th>Check</th></tr></thead><tbody>${names.map((nm, i) => `<tr><td class="mono">${esc(nm)}</td><td>${i === 0 ? mark("running", "Checking") : mark("not_checked", "Waiting")}</td></tr>`).join("")}</tbody></table></div>`; }
    else if (r.state === "failed") { head = `<section class="banner leak"><div class="body"><div class="t">${mark("failed", "The check stopped")}</div><div>It stopped before it finished. ${n(done)} of ${n(total)} repositories were done.</div></div></section>`; btn = `<a class="btn primary" href="?state=running">Check again</a>`; }
    else { const un = r.repositories_unreadable; head = `<section class="banner ${un ? "warn" : ""}"><div class="body"><div class="t">${un ? mark("unreadable", `Done, ${n(un)} not read`) : mark("clear", "Done")}</div><div class="num">${n(done)} of ${n(total)} repositories checked. Finished ${esc(date(r.finished_at.value))}. Started ${esc(date(r.started_at))}.</div></div></section>`; btn = `<a class="btn primary" href="?state=running">Check again</a>`;
      body = r.results.length ? `<div class="wrap"><table><thead><tr><th>Repository</th><th>Result</th><th class="r">Leaks found</th></tr></thead><tbody>${r.results.map((x) => `<tr class="${x.state === "unreadable" ? "un" : x.state === "leak_open" ? "lk" : ""}"><td class="mono">${esc(x.repository)}</td><td>${mark(x.state)}</td><td class="r num">${x.finds.total == null ? esc(W.why[x.finds.unknown_reason]) : n(x.finds.total)}</td></tr>`).join("")}</tbody></table></div>` : ""; }
  }
  shell("check-all", "Check all now", 0, btn, `${head}${body}`);
}

export async function menuBar() {
  const map = { "all-clear": "all-clear", "leak-open": "leak-open", "no-record": "no-record", "check-running": "all-clear", "unread-repo": "all-clear", light: "leak-open", dark: "leak-open" };
  const st = await sample("status", map[STATE] ?? "leak-open");
  const rep = STATE === "check-running" ? await sample("report", "no-record") : STATE === "unread-repo" ? await sample("report", "unreadable-repo") : null;
  const lk = st.leaking_now.state, open = st.totals.open_now;
  const unread = rep?.results?.filter((x) => x.state === "unreadable") ?? [];
  let item, panel;
  if (rep?.state === "running") { item = `${mark("running", `${n(rep.repositories_checked)}/${n(rep.repositories_total)}`)}`; panel = `<div class="t" style="font-weight:600">${mark("running", "Checking")}</div><div class="bar-prog"><i style="width:${(rep.repositories_checked / rep.repositories_total) * 100}%"></i></div><div class="num">${n(rep.repositories_checked)} of ${n(rep.repositories_total)} repositories done</div><span class="btn" aria-disabled="true">Check all now</span>`; }
  else if (lk === "yes") { item = mark("leak_open", n(open)); panel = `<div style="font-weight:600">${mark("leak_open", `${n(open)} ${open === 1 ? "leak" : "leaks"} open now`)}</div>${st.open_leaks.map(leakRow).join("")}<a class="btn primary" href="../check-all/?state=before-first">Check all now</a>`; }
  else if (lk === "unknown") { item = mark("not_checked", "No record yet"); panel = `<div style="font-weight:600">${mark("not_checked", "No record yet")}</div><div>Run a check to start the record.</div><a class="btn primary" href="../check-all/?state=before-first">Check all now</a>`; }
  else if (unread.length) { item = mark("unreadable", n(unread.length)); panel = `<div style="font-weight:600">${mark("clear", "All clear")}</div><div class="banner warn" style="padding:8px"><span class="mono">${esc(unread.map((x) => x.repository).join(", "))}</span>&nbsp;was not read. Make it readable, then check again.</div><a class="btn primary" href="../check-all/?state=running">Check again</a>`; }
  else { item = mark("clear", n(open)); panel = `<div style="font-weight:600">${mark("clear", "All clear")}</div><div class="sub">Checked ${n(st.totals.repositories_checked)} repositories in this range.</div><a class="btn primary" href="../check-all/?state=before-first">Check all now</a>`; }
  desktop(item, panel);
}
