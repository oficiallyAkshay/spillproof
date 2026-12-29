import { STATES, loadState, readJsonFromWeb, fmtClock, esc, headline, isRunning, unknownText } from "./data.mjs";
import { menuIcon, iconLabel, openBadge, setBusy } from "./parts.mjs";

const THEMES = ["auto", "light", "dark"];
const q = new URLSearchParams(location.search);
const ui = {
  state: STATES[q.get("state")] ? q.get("state") : "full",
  theme: THEMES.includes(q.get("theme")) ? q.get("theme") : "auto",
  view: q.get("view") || "home",
  repo: q.get("repo") || null,
  menu: q.get("menu") === "1",
  checking: false,
  stopped: false,
};
let data;

export function mount(view) {
  const root = document.getElementById("stage");
  async function load() {
    try {
      data = await loadState(ui.state, readJsonFromWeb);
    } catch (err) {
      return drawFailed();
    }
    draw();
  }
  // A part of the samples could not be read. Say so in the frame, keep the switcher, offer Try again.
  // Nothing is guessed: no part is drawn as clear or empty.
  function drawFailed() {
    document.documentElement.dataset.theme = ui.theme;
    const chips = Object.entries(STATES).map(([k, s]) =>
      `<button class="chip" data-state="${k}" aria-pressed="${k === ui.state}">${esc(s.label)}</button>`).join("");
    root.innerHTML = `<div class="specimen" role="group" aria-label="Sample state of the app">${chips}</div>
      <div class="window" role="region" aria-label="Spillproof"><div class="note warn" role="alert"><b>Spillproof could not read its data.</b> It draws nothing it cannot read. <button class="chip" data-action="retry">Try again</button></div></div>`;
  }
  function draw() {
    setBusy(isRunning(data, ui));
    document.documentElement.dataset.theme = ui.theme;
    const clock = data.status ? fmtClock(data.status.generated_at) : "";
    const chips = Object.entries(STATES).map(([k, s]) =>
      `<button class="chip" data-state="${k}" aria-pressed="${k === ui.state}">${esc(s.label)}</button>`).join("");
    const themes = THEMES.map((t) =>
      `<button class="chip" data-theme="${t}" aria-pressed="${t === ui.theme}">${t === "auto" ? "System" : t[0].toUpperCase() + t.slice(1)}</button>`).join("");
    const key = document.activeElement && document.activeElement.closest ? (document.activeElement.closest("[data-state],.chip[data-theme],[data-go],[data-menu],[data-repo],[data-action]") || null) : null;
    const sel = key ? [...key.attributes].filter((a) => a.name.startsWith("data-")).map((a) => `[${a.name}="${a.value}"]`).join("") : "";
    root.innerHTML = `
      <div class="specimen" role="group" aria-label="Sample state of the app">
        <span class="specimen-name">${esc(view.name)}</span>
        <span class="chips">${chips}</span><span class="chips">${themes}</span>
      </div>
      <div class="desktop">
        <div class="menubar" role="menubar" aria-label="Menu bar">
          <span class="mb-left"><b>Spillproof</b><span class="mb-menu">File</span><span class="mb-menu">View</span><span class="mb-menu">Window</span><span class="mb-menu">Help</span></span>
          <span class="mb-right">
            <button class="mb-item" data-menu aria-expanded="${ui.menu}" aria-label="${esc(iconLabel(data, ui))}">${menuIcon(data, ui)}${openBadge(data)}</button>
            <span class="mb-clock">${esc(clock)}</span>
          </span>
        </div>
        <div class="screen${ui.menu ? " has-menu" : ""}">
          ${ui.menu ? `<div class="popover" role="dialog" aria-label="Spillproof menu">${view.menuPanel(data, ui)}</div>` : ""}
          <div class="window" role="region" aria-label="Spillproof">${view.window(data, ui)}</div>
        </div>
      </div>`;
    let again = sel && root.querySelector(sel);
    // A check action turns into its opposite (Check all now to Stop) or goes off: focus goes to the control now in its place.
    if (!again && key && key.dataset.action && ["check", "stop"].includes(key.dataset.action)) again = root.querySelector('[data-action="stop"]') || root.querySelector('[data-action="check"]:not([disabled])');
    if (again) again.focus({ preventScroll: true });
    const mark = root.querySelector("[data-sel]");
    if (mark) mark.scrollIntoView({ block: "nearest" });
    const url = new URL(location.href);
    for (const k of ["state", "theme", "view", "menu", "repo"]) url.searchParams.delete(k);
    url.searchParams.set("state", ui.state); url.searchParams.set("theme", ui.theme);
    url.searchParams.set("view", ui.view); if (ui.menu) url.searchParams.set("menu", "1");
    if (ui.repo) url.searchParams.set("repo", ui.repo);
    history.replaceState(null, "", url);
  }
  const closeSteps = (except) => root.querySelectorAll("details.step[open]").forEach((x) => { if (x !== except) x.open = false; });
  root.addEventListener("toggle", (e) => { if (e.target.matches && e.target.matches("details.step") && e.target.open) closeSteps(e.target); }, true);
  root.addEventListener("click", (e) => {
    if (!e.target.closest(".step")) closeSteps(null);
    const t = e.target.closest("[data-state],.chip[data-theme],[data-go],[data-menu],[data-repo],[data-action]");
    if (!t || !root.contains(t)) return;
    if (t.dataset.state) { ui.state = t.dataset.state; ui.checking = false; ui.stopped = false; return load(); }
    if (t.dataset.theme) ui.theme = t.dataset.theme;
    if (t.dataset.go) { ui.view = t.dataset.go; ui.menu = false; }
    if ("menu" in t.dataset) ui.menu = !ui.menu;
    if (t.dataset.repo) { ui.repo = t.dataset.repo; ui.view = "repos"; ui.menu = false; }
    if (t.dataset.action === "retry") return load();
    if (t.dataset.action === "check") { ui.checking = true; ui.stopped = false; }
    if (t.dataset.action === "stop") { ui.checking = false; ui.stopped = true; }
    draw();
  });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSteps(null); if (e.key === "Escape" && ui.menu) { ui.menu = false; draw(); } });
  // A view that orders its parts by width moves them in place; the page is never rebuilt, so focus, open how-tos and scroll stay.
  if (typeof matchMedia === "function" && typeof view.onWidth === "function") matchMedia("(max-width: 760px)").addEventListener("change", (e) => view.onWidth(root, e.matches));
  load();
}
