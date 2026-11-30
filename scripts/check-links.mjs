import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve("src/content/docs");
const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (/\.(md|mdx)$/.test(entry.name)) files.push(path);
  }
}
walk(root);
const paths = new Set(files.map((file) => `/${file.slice(root.length + 1).replace(/\.mdx?$/, "").replace(/\/index$/, "")}/`));
paths.add("/");
const bad = [];
for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const [, href] of text.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    const [url] = href.split("#");
    const resolved = new URL(url, `https://docs.tokensave.dev/${file.slice(root.length + 1).replace(/\.mdx?$/, "")}/`).pathname;
    if (paths.has(resolved) || paths.has(`${resolved.replace(/\/?$/, "/")}`) ||
        existsSync(resolve(file, "..", url)) || existsSync(join("public", url.replace(/^\//, "")))) continue;
    bad.push(`${file}: ${href}`);
  }
}
if (bad.length) {
  console.error(`Unresolved relative links:\n${bad.join("\n")}`);
  process.exitCode = 1;
} else console.log(`Checked ${files.length} Markdown pages; no unresolved relative links.`);
