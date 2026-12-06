import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Every Mermaid diagram must be readable without the image: screen readers get
// accTitle and accDescr, which Mermaid renders as the SVG's <title> and <desc>.
function* docs(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* docs(path);
    else if (/\.mdx?$/.test(name)) yield path;
  }
}

// Words Mermaid reserves in flowcharts; using one as a node ID breaks the diagram.
const RESERVED_IDS = ["graph", "end", "subgraph", "flowchart", "style", "class", "click", "default"];

test("every Mermaid diagram has an accessible title and description", () => {
  let diagrams = 0;
  for (const file of docs("src/content/docs")) {
    const source = readFileSync(file, "utf8");
    for (const [, body] of source.matchAll(/```mermaid\n([\s\S]*?)```/g)) {
      diagrams++;
      const first = body.split("\n")[0].trim();
      assert.match(body, /^\s*accTitle: \S/m, `${file}: "${first}" diagram has no accTitle`);
      assert.match(body, /^\s*accDescr: \S/m, `${file}: "${first}" diagram has no accDescr`);
      for (const id of RESERVED_IDS) {
        assert.doesNotMatch(body, new RegExp(`^\\s*${id}\\s*[\\[({]`, "m"), `${file}: node ID "${id}" is reserved by Mermaid`);
      }
    }
  }
  assert.ok(diagrams > 0, "no Mermaid diagrams found");
});
