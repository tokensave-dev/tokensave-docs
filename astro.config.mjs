import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import sitemap from "@astrojs/sitemap";
import mermaid from "astro-mermaid";
import GithubSlugger from "github-slugger";
import { existsSync, readFileSync } from "node:fs";

/** Plain text of a Markdown heading, as it appears in the rendered page. */
function headingText(markdown) {
  return markdown
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links
    .replace(/`([^`]*)`/g, "$1") // inline code
    .replace(/(\*\*|__|\*|_)(\S[^*_]*?)\1/g, "$2") // emphasis
    .replace(/ -- /g, " – ") // smartypants
    .trim();
}

/**
 * Headings (## and ###) of a docs page, with the IDs Astro gives them.
 * Uses github-slugger, the slugger Astro uses, over every heading in order,
 * so repeated headings get the same numeric suffixes.
 */
function headings(page) {
  const slugger = new GithubSlugger();
  const file = ["md", "mdx"]
    .map((ext) => new URL(`./src/content/docs/${page}.${ext}`, import.meta.url))
    .find((url) => existsSync(url));
  const source = readFileSync(file, "utf8")
    .replace(/^---\n[\s\S]*?\n---\n/, "") // frontmatter
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, ""); // fenced code: `# …` there is not a heading
  return [...source.matchAll(/^(#{1,6}) (.+?)\s*#*\s*$/gm)]
    .map(([, hashes, markdown]) => {
      const text = headingText(markdown);
      return { level: hashes.length, text, slug: slugger.slug(text) };
    })
    .filter(({ level }) => level === 2 || level === 3);
}

/**
 * A sidebar entry for a docs page. A page with sections becomes a collapsible
 * group: "Overview" opens the page, then one link per ## section. A section
 * with ### subsections becomes a group of its own, so every subsection is
 * reachable from the left menu at every width. Generated from the Markdown, so
 * the links follow the headings; `npm run anchors` checks them after a build.
 */
function page(label, slug) {
  const base = `/${slug}/`;
  const sections = [];
  for (const { level, text, slug: id } of headings(slug)) {
    const link = { label: text, link: `${base}#${id}` };
    if (level === 2) sections.push({ ...link, children: [] });
    else if (sections.length) sections.at(-1).children.push(link);
  }
  if (sections.length < 2) return { label, link: base };
  return {
    label,
    collapsed: true,
    items: [
      { label: "Overview", link: base },
      ...sections.map(({ label: text, link, children }) =>
        children.length === 0
          ? { label: text, link }
          : {
              label: text,
              collapsed: children.length > 15,
              items: [{ label: "Overview", link }, ...children],
            },
      ),
    ],
  };
}

export default defineConfig({
  site: "https://docs.tokensave.dev",
  output: "static",
  integrations: [
    sitemap(),
    // Renders ```mermaid blocks in the browser (bundled, no CDN). autoTheme follows the
    // sun/moon toggle via data-theme; colours are aligned with the site palette in custom.css.
    // Must come before Starlight so the blocks are converted before Expressive Code sees them.
    mermaid({
      theme: "dark",
      autoTheme: true,
      enableLog: false,
      mermaidConfig: {
        fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace",
        // Mermaid measures labels narrower than monospace renders them; give labels room.
        flowchart: { curve: "basis", htmlLabels: true, wrappingWidth: 240, padding: 10, nodeSpacing: 30, rankSpacing: 40 },
        sequence: { mirrorActors: false, wrap: true, width: 120, actorMargin: 30, messageMargin: 30, boxMargin: 8 },
      },
    }),
    starlight({
      title: "TokenSave Docs",
      description: "Installation, configuration and technical guides for TokenSave.",
      favicon: "/favicon.svg",
      logo: { src: "./src/assets/logo.png", alt: "" },
      // Match tokensave.dev: same palettes and the same sun/moon theme toggle (see "Theme toggle" in AGENTS.md).
      expressiveCode: { themes: ["github-dark-default", "github-light-default"] },
      routeMiddleware: "./src/routeData.ts",
      components: {
        Header: "./src/components/Header.astro",
        Sidebar: "./src/components/Sidebar.astro",
        MobileMenuFooter: "./src/components/MobileMenuFooter.astro",
        ThemeProvider: "./src/components/ThemeInit.astro",
        ThemeSelect: "./src/components/ThemeToggle.astro",
      },
      social: [
        { icon: "github", label: "GitHub", href: "https://github.com/tokensave-dev/tokensave-cli" },
      ],
      customCss: ["./src/styles/custom.css"],
      sidebar: [
        { label: "Welcome", link: "/" },
        { label: "Product website ↗", link: "https://tokensave.dev/" },
        {
          label: "Getting started",
          items: [
            page("Installation", "getting-started/installation"),
            page("First index", "guides/indexing"),
          ],
        },
        {
          label: "Guides",
          items: [
            page("Configuration", "guides/configuration"),
            page("Supported languages", "guides/languages"),
            page("Privacy", "guides/privacy"),
            page("Multi-branch indexing", "guides/multi-branch"),
            page("Troubleshooting", "guides/troubleshooting"),
          ],
        },
        {
          label: "Integrations",
          items: [
            page("Agent integrations", "integrations/agents"),
            page("Plugins", "integrations/plugins"),
          ],
        },
        {
          label: "Reference",
          items: [
            page("CLI", "reference/cli"),
            page("MCP tools", "reference/mcp"),
            page("Open Knowledge Format", "reference/okf"),
          ],
        },
        {
          label: "Architecture",
          items: [
            page("How TokenSave works", "architecture/overview"),
            page("Core engine & crates", "architecture/core"),
          ],
        },
        {
          label: "More",
          items: [page("FAQ", "troubleshooting/faq")],
        },
      ],
      head: [
        { tag: "meta", attrs: { name: "theme-color", content: "#0d1117" } },
        ...(process.env.PUBLIC_DEPLOY_CONTEXT === "preview"
          ? [{ tag: "meta", attrs: { name: "robots", content: "noindex, nofollow" } }]
          : []),
      ],
    }),
  ],
});
