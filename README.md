# TokenSave Documentation

The standalone Astro Starlight documentation site for [docs.tokensave.dev](https://docs.tokensave.dev/). Product marketing, comparisons, benchmarks, releases and community pages belong to [tokensave.dev](https://tokensave.dev/).

## Develop

Requirements: Node.js 20+ and npm.

```sh
npm ci
npm run dev
npm run check
npm run links
npm run build
npm run preview
```

Starlight's built-in local search is enabled. Content is authored and built in this repository; no website checkout or cross-repository build is needed. The CLI and MCP pages are migrated from the canonical CLI repository's maintained references. Verify version-specific commands against current releases before editing.

## CI, deployment and rollback

Pull requests run content link validation, Astro diagnostics and a static production build. Production deployment, domain configuration and DNS are deliberately not changed until an authorized maintainer has verified preview, host ownership, HTTPS and redirects. For cutover, deploy a reviewed commit to preview, validate search/keyboard/mobile/legacy URLs, record the currently served build and restore procedure, and only then switch hosting. Roll back by redeploying the recorded prior build and restoring prior routing. Do not remove the existing docs source or live deployment before verification.

## Content ownership and release sync

- This repository owns public installation, configuration, CLI/MCP, agent, indexing, language, privacy and troubleshooting guidance.
- The CLI repository (`tokensave-cli`) retains its README, internal architecture and engineering notes.
- `tokensave-core`, `tokensave-mcp`, `tokensave-plugins` and `tokensave-benchmarks` retain their repository-specific READMEs, methodology and implementation documentation; this site links to them and identifies preview or planned work as such.
- When CLI, core or plugin releases change user-visible behavior, submit a docs pull request against the supported release. Examples must match released features; mark beta or planned features explicitly.
- Do not duplicate product comparisons, news, release notes or community content from the website.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Use focused pull requests, test all links and anchors, and include the TokenSave release/version against which examples were checked.
