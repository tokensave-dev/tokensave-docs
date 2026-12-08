import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The theme choice must be shared with tokensave.dev (see "Theme toggle" in AGENTS.md).
// The browser test for both directions lives in the tokensave-dev.github.io repository,
// which runs the same ThemeInit.astro and ThemeToggle.astro.
test("theme choice is a cookie shared with tokensave.dev", () => {
  for (const file of ["src/components/ThemeInit.astro", "src/components/ThemeToggle.astro"]) {
    const source = readFileSync(file, "utf8");
    assert.match(source, /tokensave-theme=\(light\|dark\)/, `${file} reads the shared cookie`);
    assert.match(source, /domain=tokensave\.dev/, `${file} scopes the cookie to tokensave.dev`);
    assert.doesNotMatch(source, /localStorage\.setItem/, `${file} must not save the theme per site`);
  }
});

test("Starlight uses the shared theme components", () => {
  const config = readFileSync("astro.config.mjs", "utf8");
  assert.match(config, /ThemeProvider: "\.\/src\/components\/ThemeInit\.astro"/);
  assert.match(config, /ThemeSelect: "\.\/src\/components\/ThemeToggle\.astro"/);
});
