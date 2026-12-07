import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const pages = readdirSync("src/content/docs", { recursive: true })
  .filter((file) => /\.mdx?$/.test(file))
  .map((file) => join("src/content/docs", file));

test("pages do not repeat their title as a # heading", () => {
  for (const page of pages) {
    const body = readFileSync(page, "utf8")
      .replace(/^---\n[\s\S]*?\n---\n/, "")
      .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, "");
    // Starlight renders the frontmatter title as the page's <h1>.
    assert.doesNotMatch(body, /^# /m, `${page}: remove the # heading; the frontmatter title is shown already`);
  }
});
