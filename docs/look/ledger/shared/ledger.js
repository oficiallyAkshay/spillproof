// Shared parts for the Ledger direction. Every number is read from contract
// sample files through contract fields. A value with no field is never made up.
// Usage: const L = window.Ledger; L.load(["status","runs","repositories","rules"], "full")

(function () {
  const BASE = new URL("../../../contract/samples/", document.currentScript.src).href;

  async function load(kinds, variant) {
    const out = {};
    for (const k of kinds) {
      const names = { rules: variant === "no-list" ? "no-list" : variant };
      const file = (names[k] || variant) + ".json";
      let r = await fetch(BASE + k + "/" + file);
      if (!r.ok) r = await fetch(BASE + k + "/full.json");
      out[k] = r.ok ? await r.json() : null;
    }
    return out;
  }

  const words = (s) => (s || "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

  // Value-or-unknown: contract fields hold {value, unknown_reason}
  const known = (f) => (f && f.value !== null && f.value !== undefined ? f.value : null);
  const reason = (f) => (f && f.unknown_reason ? words(f.unknown_reason) : "Not known");

  function age(ms) {
    if (ms == null) return "Age not known";
    const m = Math.round(ms / 60000);
    if (m < 60) return m + " min";
    const h = Math.round(m / 60);
    return h < 48 ? h + " h" : Math.round(h / 24) + " days";
  }
  function dur(ms) {
    if (ms == null) return null;
    const s = Math.round(ms / 1000);
    return s < 60 ? s + " s" : Math.floor(s / 60) + " min " + (s % 60) + " s";
  }
  const day = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const clock = (iso) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

  const STATE_WORD = { clear: "Clear", leaking: "Leak open", no_record: "No record yet", unreadable: "Not read", running: "Checking" };
  const mark = (s) => `<span class="lg-mark" data-state="${s}" aria-hidden="true"></span>`;
  const stateCell = (s) => `${mark(s)} <span class="lg-state-word" data-state="${s}">${STATE_WORD[s] || words(s)}</span>`;
  const kinds = (list) => (list || []).map((k) => `<span class="lg-kind">${words(k.kind)} ${k.count}</span>`).join("");

  // The window: system frame. The mock leaves the control space empty.
  function window_(opts) {
    const items = [
      ["home", "Home", opts.openCount],
      ["repositories", "Repositories", opts.repoCount],
      ["rules", "Rules", null],
    ];
    const nav = items.map(([id, name, n]) =>
      `<a class="lg-side-item" href="${id}.html" ${opts.page === id ? 'aria-current="page"' : ""} ${id === "home" && opts.openCount > 0 ? 'data-alert="true"' : ""}>${name}${n != null ? `<span class="lg-count lg-num">${n}</span>` : ""}</a>`).join("");
    return `<div class="lg-stage"><div class="lg-window" role="application" aria-label="Spillproof window">
      <nav class="lg-sidebar" aria-label="Sections"><div class="lg-window-controls-space"></div><div class="lg-sidebar-group">Watching</div>${nav}<div class="lg-side-foot">${opts.foot || ""}</div></nav>
      <div class="lg-main"><header class="lg-toolbar"><span class="lg-toolbar-title">${opts.title}</span><span class="lg-toolbar-sub">${opts.sub || ""}</span>
      <div class="lg-toolbar-end">${opts.toolbarEnd || ""}</div></header><main class="lg-content">${opts.body}</main></div></div></div>`;
  }

  const checkButton = (running) =>
    `<button class="lg-button" data-primary="true" ${running ? 'aria-busy="true" disabled' : ""}>${running ? mark("running") + " Checking…" : "Check all now"}</button>`;

  // The tape: one column per run, height = finds.total from runs[].
  function tape(runs) {
    const max = Math.max(1, ...runs.map((r) => r.finds.total || 0));
    const rows = runs.slice().reverse();
    const cols = rows.map((r) => {
      const o = r.outcome === "running" ? "running" : r.finds.total == null ? "unknown" : r.finds.total === 0 ? "clear" : "found";
      const h = r.finds.total ? Math.max(8, (r.finds.total / max) * 100) : 0;
      const v = r.finds.total == null ? "–" : r.finds.total;
      return `<div class="lg-tape-col" title="${day(r.started_at)} ${clock(r.started_at)}"><div class="lg-tape-value">${v}</div><div class="lg-tape-bar" data-outcome="${o}" style="${o === "found" ? "height:" + h + "%" : ""}"></div></div>`;
    }).join("");
    const labels = rows.map((r) => `<span>${day(r.started_at)}</span>`).join("");
    return `<section class="lg-tape" aria-label="Leaks found by each check"><div class="lg-label">Leaks found by each check, oldest to newest</div>
      <div class="lg-tape-plot">${cols}</div><div class="lg-tape-labels">${labels}</div>
      <div class="lg-legend"><span>Solid: leaks found</span><span>Outline: clean check</span><span>Striped: running</span><span>Dashed: not known</span></div></section>`;
  }

  window.Ledger = { load, words, known, reason, age, dur, day, clock, mark, stateCell, kinds, window: window_, checkButton, tape, STATE_WORD };
})();
