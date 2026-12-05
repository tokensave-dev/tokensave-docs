import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://docs.tokensave.dev",
  output: "static",
  integrations: [
    sitemap(),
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
          label: "More",
          items: [
            { label: "Core engine", link: "/architecture/core/" },
            { label: "FAQ", link: "/troubleshooting/faq/" },
          ],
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
