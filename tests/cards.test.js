import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Starlight's <Card> has no href prop: an href on it is silently dropped and the
// card is not a link. Use <LinkCard> for cards that navigate.
function* mdx(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* mdx(path);
    else if (name.endsWith(".mdx")) yield path;
  }
}

test("navigation cards use LinkCard, not Card with href", () => {
  for (const file of mdx("src/content/docs")) {
    const source = readFileSync(file, "utf8");
    for (const [tag] of source.matchAll(/<Card\b[^>]*>/g)) {
      assert.doesNotMatch(tag, /\bhref=/, `${file}: ${tag} — use <LinkCard> for a card that links`);
    }
  }
});

test("homepage cards link to the main sections", () => {
  const home = readFileSync("src/content/docs/index.mdx", "utf8");
  for (const href of ["/getting-started/installation/", "/reference/cli/", "/integrations/agents/", "/architecture/overview/"]) {
    assert.match(home, new RegExp(`<LinkCard[^>]*href="${href}"`), `homepage has no LinkCard to ${href}`);
  }
});
