import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import sitemap from "@astrojs/sitemap";
import mermaid from "astro-mermaid";
import GithubSlugger from "github-slugger";
import { readFileSync } from "node:fs";

/**
 * Sidebar links to the sections (## headings) of a long page, so they are
 * reachable from the left menu at every width. Generated from the Markdown
 * with the slugger Astro uses for heading IDs, so links follow the headings.
 */
function sectionLinks(file, base) {
  const slugger = new GithubSlugger();
  const source = readFileSync(new URL(file, import.meta.url), "utf8")
    .replace(/^---\n[\s\S]*?\n---\n/, "") // frontmatter
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, ""); // fenced code: `# …` there is not a heading
  const headings = [...source.matchAll(/^(#{1,6}) (.+?)\s*#*\s*$/gm)];
  // Slug every heading in order (as Astro does) so duplicates get the same suffixes.
  return headings
    .map(([, hashes, text]) => ({ level: hashes.length, text, slug: slugger.slug(text) }))
    .filter(({ level }) => level === 2)
    .map(({ text, slug }) => ({ label: text, link: `${base}#${slug}` }));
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
      components: {
        Header: "./src/components/Header.astro",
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
            { label: "Installation", link: "/getting-started/installation/" },
            { label: "First index", link: "/guides/indexing/" },
          ],
        },
        {
          label: "Guides",
          items: [
            { label: "Configuration", link: "/guides/configuration/" },
            { label: "Supported languages", link: "/guides/languages/" },
            { label: "Privacy", link: "/guides/privacy/" },
            { label: "Multi-branch indexing", link: "/guides/multi-branch/" },
            { label: "Troubleshooting", link: "/guides/troubleshooting/" },
          ],
        },
        {
          label: "Integrations",
          items: [
            { label: "Agent integrations", link: "/integrations/agents/" },
            { label: "Plugins", link: "/integrations/plugins/" },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "CLI", link: "/reference/cli/" },
            { label: "MCP tools", link: "/reference/mcp/" },
            { label: "Open Knowledge Format", link: "/reference/okf/" },
          ],
        },
        {
          label: "Architecture",
          items: [
            {
              label: "How TokenSave works",
              collapsed: true,
              items: [
                { label: "Overview", link: "/architecture/overview/" },
                ...sectionLinks("./src/content/docs/architecture/overview.md", "/architecture/overview/"),
              ],
            },
            { label: "Core engine & crates", link: "/architecture/core/" },
          ],
        },
        {
          label: "More",
          items: [{ label: "FAQ", link: "/troubleshooting/faq/" }],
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
