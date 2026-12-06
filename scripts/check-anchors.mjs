// Checks every internal link with a #fragment in the built site (dist/), including
// the generated sidebar section links, against the ids of the target page.
// Run after `npm run build`; `npm run links` cannot see headings or the sidebar.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

if (!existsSync("dist")) {
  console.error("dist/ is missing: run `npm run build` first.");
  process.exit(1);
}
const pages = [];
(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith(".html")) pages.push(path);
  }
})("dist");

const ids = new Map();
const idsOf = (file) => {
  if (!ids.has(file)) ids.set(file, new Set([...readFileSync(file, "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return ids.get(file);
};
const decode = (value) => decodeURIComponent(value.replace(/&amp;/g, "&"));

const bad = new Set();
let checked = 0;
for (const page of pages) {
  const html = readFileSync(page, "utf8");
  for (const [, path, fragment] of html.matchAll(/href="(\/[^"#?]*)?#([^"]+)"/g)) {
    if (fragment === "_top") continue;
    const target = path ? join("dist", path, path.endsWith("/") ? "index.html" : "") : page;
    checked++;
    if (!existsSync(target)) bad.add(`${page}: ${path}#${fragment} (no such page)`);
    else if (!idsOf(target).has(decode(fragment))) bad.add(`${page}: ${path ?? ""}#${fragment}`);
  }
}
if (bad.size) {
  console.error(`Links to missing sections:\n${[...bad].join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`Checked ${checked} section links in ${pages.length} pages; all resolve.`);
}
