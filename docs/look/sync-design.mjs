/* Copies one direction into .report/design/<dir> (or the root itself for tide) so the capture command can serve it. */
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
const dir = process.argv[2];
const out = dir === "tide" ? ".report/design" : `.report/design/${dir}`;
const src = `docs/look/${dir}`;
mkdirSync(out, { recursive: true });
const map = { overview: "home", repositories: "repositories", rules: "rules", "check-all": "check-all", "menu-bar": "menu-bar" };
for (const [from, to] of Object.entries(map)) { mkdirSync(`${out}/${to}`, { recursive: true }); cpSync(`${src}/${from}/index.html`, `${out}/${to}/index.html`); }
mkdirSync(`${out}/shared`, { recursive: true });
cpSync(`${src}/shared`, `${out}/shared`, { recursive: true });
if (dir !== "tide") {
  cpSync("docs/look/tide/shared/app.js", `${out}/shared/base.js`);
  cpSync("docs/look/tide/shared/style.css", `${out}/shared/base.css`);
  writeFileSync(`${out}/shared/load.js`, readFileSync("docs/look/data/load.js", "utf8").replaceAll("../tide/shared/app.js", "./base.js"));
  const f = `${out}/shared/app.js`;
  writeFileSync(f, readFileSync(f, "utf8").replaceAll("../../tide/shared/app.js", "./base.js").replaceAll("../data/load.js", "./load.js"));
  for (const h of Object.values(map)) { const p = `${out}/${h}/index.html`; writeFileSync(p, readFileSync(p, "utf8").replaceAll("../../tide/shared/style.css", "../shared/base.css")); }
}
rmSync(`${out}/contract`, { recursive: true, force: true });
cpSync("contract/samples", `${out}/contract/samples`, { recursive: true });
cpSync("contract/facts.json", `${out}/contract/facts.json`);
