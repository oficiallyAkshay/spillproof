// Grid: the watch as a coverage matrix. Columns are the repositories, rows are the checks Spillproof
// runs; each cell says what that check found in that repository, or that it could not say.
// The history of checks is a row of beads under the grid. An open leak is a to-do under the grid on a wide window and above it on a phone.
import { KIND, REPO_STATE, SCOPE, esc, fmtAge, fmtDay, fmtClock, fmtAgo, fmtRange, fmtDuration, unknownText, isRunning } from "../shared/data.mjs";
import { statusPill, sayHeadline, repoTag, outcomeTag, checkControl, shape, errorBanner, reportLine, nextControl, noneWord, lastCheckAgo, menuIcon } from "../shared/parts.mjs";

export const name = "Grid";

// On crossing the phone width, move the one region that does not hold focus; nothing is rebuilt.
export function onWidth(root, narrow) {
  const todo = root.querySelector(".o-todo"), grid = root.querySelector(".o-grid");
  if (!todo || !grid) return;
  // To do first on a phone, grid first on a wide window.
  if (todo.contains(document.activeElement)) { if (narrow) todo.after(grid); else todo.before(grid); }
  else if (narrow) grid.before(todo); else grid.after(todo);
  const f = document.activeElement;
  if (f && f !== document.body && root.contains(f)) f.scrollIntoView({ block: "nearest" });
}

// One cell: only a read repository may say "none"; everything else says why it cannot, once per column.
function colNote(rep) {
  if (rep.state === "unreadable") return ["warn", "Cannot read this repository"];
  if (rep.state === "not_checked") return ["mute", "Not checked yet"];
  if (!["clear", "leak_open"].includes(rep.state) || rep.finds.total == null) return ["mute", unknownText(rep.finds && rep.finds.unknown_reason)];
  return null;
}
function cell(rep, kind) {
  const hit = rep.finds.by_kind.find((k) => k.kind === kind);
  return hit ? `<button class="gc leak" data-repo="${esc(rep.name)}" title="Open ${esc(rep.name)}: its finds in the last check">${shape("leak")}<b class="num">${hit.count}</b><span class="sr"> ${esc(KIND[kind])} found in ${esc(rep.name)}</span></button>` : `<span class="gc ok" title="None found">${shape("ok")}<span class="sr">None found</span></span>`;
}

function matrix(d, ui) {
  const reps = d.repositories.repositories, checks = d.rules.checks;
  const head = reps.map((r) => `<th scope="col" ${r.name === ui.repo ? "data-sel" : ""}><button class="link rn" title="${esc(r.name)}" data-repo="${esc(r.name)}">${esc(r.name)}</button><div>${repoTag(r.state)}</div></th>`).join("");
  const rows = checks.map((c, i) => `<tr><th scope="row">${esc(KIND[c.id])}</th>${reps.map((r) => { const n = colNote(r); if (!n) return `<td>${cell(r, c.id)}</td>`; return i === 0 ? `<td class="merged" rowspan="${checks.length}"><span class="gc ${n[0]}">${shape(n[0])}<span>${esc(n[1])}</span></span></td>` : ""; }).join("")}</tr>`).join("");
  const running = isRunning(d, ui);
  const hasList = d.status && d.status.open_leaks.length;
  const cap = running ? "The grid shows the last finished check." : `Each cell counts the finds of the last check in that repository.${hasList ? " The open leaks are listed under To do." : ""}`;
  return `<div class="gridwrap" tabindex="0" role="region" aria-label="Checks by repository, scrolls sideways"><table class="gridt" aria-describedby="gcap"><thead><tr><th scope="col"><span class="quiet">Check</span></th>${head}</tr></thead><tbody>${rows}</tbody></table></div><p class="gcap" id="gcap">${esc(cap)}</p>`;
}

function todo(d) {
  const open = d.status ? d.status.open_leaks : [];
  const blind = d.repositories ? d.repositories.repositories.filter((r) => r.state === "unreadable") : [];
  const access = blind.length ? `<section class="todo blindsec"><h2>Cannot read</h2><ol>${blind.map((r) => `<li class="blind"><div><button class="link" data-repo="${esc(r.name)}">${esc(r.name)}</button> <span class="quiet">Spillproof cannot read it, so nothing is known about it.</span></div>${nextControl("grant_read_access")}</li>`).join("")}</ol></section>` : "";
  if (!open.length) return access;
  const stateOf = (n) => { const r = d.repositories && d.repositories.repositories.find((x) => x.name === n); return r ? r.state : null; };
  return `<section class="todo"><h2>To do</h2><ol>${open.map((l) => `<li><div><button class="link" data-repo="${esc(l.repository)}">${esc(l.repository)}</button> <span class="quiet">${esc(KIND[l.kind])}, open <span class="num">${esc(fmtAge(l.age_ms))}</span></span>${stateOf(l.repository) && stateOf(l.repository) !== "leak_open" ? `<span class="conflict">The status reports this leak, but the repository now reads "${esc(REPO_STATE[stateOf(l.repository)].toLowerCase())}". Check again to settle it.</span>` : ""}</div>${nextControl(l.next_step)}</li>`).join("")}</ol></section>${access}`;
}

function beads(d) {
  const runs = d.runs ? d.runs.runs : [];
  if (!runs.length) return `<p class="quiet">No checks yet. Check all now runs the first one.</p>`;
  const li = runs.map((r) => `<li><span class="bday num">${esc(fmtDay(r.started_at))}</span>${outcomeTag(r.outcome)}<span class="num bn">${r.outcome === "running" ? "" : r.finds.total == null ? `<span class="quiet">${esc(unknownText(r.finds.unknown_reason))}</span>` : `${r.finds.total} ${r.finds.total === 1 ? "find" : "finds"}`}</span><span class="quiet">${esc(SCOPE[r.scope])}${r.outcome === "running" ? "" : ", "}${r.outcome === "running" ? "" : r.duration_ms.value != null ? esc(fmtDuration(r.duration_ms.value)) : esc(unknownText(r.duration_ms.unknown_reason))}</span></li>`).join("");
  return `<section class="beads"><h2>Checks, newest first <span class="quiet">${d.runs.runs.length} shown of ${d.status ? d.status.totals.runs : d.runs.page.total}</span></h2><ol>${li}</ol></section>`;
}

function stateOk(d) {
  const st = d.status;
  return st && ["yes", "no"].includes(st.leaking_now.state);
}

function conflictNote(d) {
  const r = d.report, reps = d.repositories ? d.repositories.repositories : [];
  const not = reps.filter((x) => x.state === "not_checked").length;
  if (r && r.state !== "running" && r.repositories_checked === r.repositories_total && not) return `<p class="conflict">The report counts every repository as checked, but <span class="num">${not}</span> still read "Not checked yet". Check all now settles it.</p>`;
  return "";
}

function home(d, ui) {
  if (d.error && !d.status) return `<div class="pad">${errorBanner(d)}</div>`;
  if (!stateOk(d)) return `<div class="pad"><p class="big">Nothing recorded yet.</p><p class="quiet">Check all now writes the first record.</p></div>`;
  if (!d.repositories || !d.repositories.totals.repositories) return `<div class="pad"><p class="big">Nothing is watched yet.</p><p class="quiet">Put the pre-push hook in a repository and Spillproof starts watching it.</p></div>`;
  const sh = sayHeadline(d);
  return `<div class="pad homepad"><h1 class="verdict ${sh.tone}">${esc(sh.text)}</h1>${isRunning(d, ui) ? `<p class="conflict">A check is running. The list and the grid show the last finished check.</p>` : ""}${reportLine(d)}${conflictNote(d)}${(typeof matchMedia === "function" && matchMedia("(max-width: 760px)").matches) ? `<div class="o-todo" id="todo">${todo(d)}</div><div class="o-grid">${matrix(d, ui)}</div>` : `<div class="o-grid">${matrix(d, ui)}</div><div class="o-todo" id="todo">${todo(d)}</div>`}${beads(d)}</div>`;
}

function repos(d, ui) {
  const r = d.repositories;
  if (!r && d.error) return `<div class="pad">${errorBanner(d)}</div>`;
  if (!r || !r.repositories.length) return `<div class="pad"><p class="big">Nothing is watched yet.</p></div>`;
  const items = r.repositories.map((x) => {
    const when = x.state === "not_checked" ? "No check yet" : x.state === "unreadable" ? "" : x.last_check.value ? "Check began " + esc(fmtAgo(d.status ? d.status.generated_at : x.last_check.value, x.last_check.value)) : esc(unknownText(x.last_check.unknown_reason));
    const finds = x.state === "not_checked" || x.state === "unreadable" ? "" : x.finds.total == null ? `<span class="quiet">${esc(unknownText(x.finds.unknown_reason))}</span>` : `<span class="num">${x.finds.total}</span> ${x.finds.total === 1 ? "find" : "finds"}`;
    const kinds = x.finds.by_kind.map((k) => `<li>${esc(KIND[k.kind])}: <span class="num">${k.count}</span></li>`).join("");
    const mine = (d.status ? d.status.open_leaks : []).filter((l) => l.repository === x.name).map((l) => `<div class="mine"><span>${esc(KIND[l.kind])}, open <span class="num">${esc(fmtAge(l.age_ms))}</span></span>${nextControl(l.next_step)}</div>`).join("");
    return `<details class="rrow" ${x.name === ui.repo ? "open data-sel" : ""}><summary><b>${esc(x.name)}</b>${repoTag(x.state)}<span class="quiet">${when}</span><span>${finds}</span></summary><div class="rbody">${kinds ? `<ul class="kinds">${kinds}</ul>` : mine ? "" : `<p class="quiet">${x.state === "clear" ? esc(noneWord(d)) : x.state === "unreadable" ? "Nothing is known: Spillproof cannot read it." : x.state === "not_checked" ? "Not checked yet." : "Nothing to list."}</p>`}${x.state === "unreadable" ? `<div class="mine"><span>Spillproof needs read access</span>${nextControl("grant_read_access")}</div>` : ""}${mine}</div></details>`;
  }).join("");
  return `<div class="pad"><h1 class="h1">Repositories <span class="num">${r.totals.repositories}</span></h1>${isRunning(d, ui) ? `<p class="conflict">A check is running. These figures are from the last finished check.</p>` : ""}${items}</div>`;
}

function rules(d, ui) {
  const reps = d.repositories ? d.repositories.repositories : [];
  const pl = d.rules.private_list;
  const anyRead = reps.some((r) => ["clear", "leak_open"].includes(r.state));
  const items = d.rules.checks.map((c) => {
    const where = reps.filter((r) => ["clear", "leak_open"].includes(r.state) && r.finds.by_kind.some((k) => k.kind === c.id)).map((r) => `<span class="tag leak">${shape("leak")}${esc(r.name)} <span class="num">${r.finds.by_kind.find((k) => k.kind === c.id).count}</span></span>`).join(" ");
    return `<li><b>${esc(KIND[c.id])}</b><span class="quiet">${esc(c.text)}</span><span class="where">${where || `<span class="quiet">${anyRead ? esc(noneWord(d)) : "Not checked yet"}</span>`}</span></li>`;
  }).join("");
  return `<div class="pad"><h1 class="h1">What Spillproof checks</h1>${isRunning(d, ui) ? `<p class="conflict">A check is running. These figures are from the last finished check.</p>` : ""}<p class="quiet">${pl.state === "in_use" ? "Your private list is in use." : pl.state === "not_in_use" ? "No private list is in use. Private words and names are not checked." : esc(unknownText(pl.unknown_reason))}</p><ul class="rules">${items}</ul></div>`;
}

export function window(d, ui) {
  const tab = (id, label) => `<button data-go="${id}" ${(ui.view === id || (id === "home" && !["repos", "rules"].includes(ui.view))) ? 'aria-current="page"' : ""}>${label}</button>`;
  const body = ui.view === "repos" ? repos(d, ui) : ui.view === "rules" ? rules(d, ui) : home(d, ui);
  return `<header class="titlebar"><span class="lights"><i></i><i></i><i></i></span><nav class="seg" aria-label="Views">${tab("home", "Home")}${tab("repos", "Repositories")}${tab("rules", "Rules")}</nav><span class="spacer"></span>${statusPill(d)}<span class="check">${checkControl(d, ui)}</span></header>
    <main class="body scroll">${body}</main>`;
}

export function menuPanel(d, ui) {
  const open = d.status ? d.status.open_leaks : [];
  const s = sayHeadline(d), ago = lastCheckAgo(d), first = open[0];
  const newest = first ? `<p class="mp-new"><b>${esc(first.repository)}</b><br><span class="quiet">${esc(KIND[first.kind])}, open ${esc(fmtAge(first.age_ms))}</span></p>${open.length > 1 ? `<p class="quiet mp-last">and <span class="num">${open.length - 1}</span> more in the window</p>` : ""}` : "";
  return `<div class="mp"><div class="mp-head ${s.tone}"><span class="lead-icon">${menuIcon(d, ui)}</span><b>${open.length ? `<span class="num">${open.length}</span> open` : esc(s.text)}</b></div>${errorBanner(d)}${newest}${ago ? `<p class="quiet mp-last">Last check ${ago}</p>` : ""}<div class="mp-actions">${checkControl(d, ui)}<button class="btn" data-go="home">Open Spillproof</button></div></div>`;
}
