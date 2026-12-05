// Main navigation of tokensave.dev, mirrored so the docs header matches the website.
// Keep in sync with navItems in tokensave-website/src/layouts/SiteLayout.astro.
export const siteNav: { href: string; label: string; current?: boolean }[] = [
  { href: "https://tokensave.dev/benchmarks/", label: "Benchmarks" },
  { href: "https://tokensave.dev/vs", label: "Compare" },
  { href: "https://tokensave.dev/blog/", label: "Blog" },
  { href: "https://tokensave.dev/changelog/", label: "Changelog" },
  { href: "https://tokensave.dev/community/", label: "Community" },
  { href: "/", label: "Documentation", current: true },
];
