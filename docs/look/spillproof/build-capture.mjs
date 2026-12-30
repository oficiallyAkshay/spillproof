/* Makes the served copy the capture command needs: node docs/look/spillproof/build-capture.mjs <direction> [id-prefix]
   Copies the page code and the contract samples under .report/design and writes one small page per screen.
   The pages are the same code as docs/look/spillproof/<direction>/index.html. Nothing here is hand-typed data. */
import { cpSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..");
const [dir = "beacon", prefix = ""] = process.argv.slice(2);
const out = join(root, ".report", "design");
cpSync(join(here, "kit"), join(out, "spillproof", "kit"), { recursive: true });
cpSync(join(here, dir), join(out, "spillproof", dir), { recursive: true });
cpSync(join(root, "contract", "samples"), join(out, "contract", "samples"), { recursive: true });
for (const screen of ["home", "repositories", "rules", "menu-bar", "check-all"]) {
  const id = prefix ? prefix + "-" + screen : screen;
  mkdirSync(join(out, id), { recursive: true });
  writeFileSync(join(out, id, "index.html"), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Spillproof ${dir} ${screen}</title>
<link rel="stylesheet" href="../spillproof/kit/base.css"><link rel="stylesheet" href="../spillproof/${dir}/app.css"></head>
<body><div id="app"></div>
<script type="module">import { boot } from "../spillproof/${dir}/app.mjs"; boot({ screen: "${screen}" });</script></body></html>
`);
}
console.log("built", dir, prefix || "(no prefix)");
