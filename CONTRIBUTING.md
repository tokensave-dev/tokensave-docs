# Contributing to TokenSave Docs

- Keep technical user guidance here. Product landing pages, comparisons, blog, changelog and community pages belong to [tokensave-dev.github.io](https://github.com/tokensave-dev/tokensave-dev.github.io).
- Verify CLI/MCP examples against a released version; reference its release and flag beta/planned functionality.
- Keep core and MCP Rust API and internal architecture docs with `tokensave-core` and `tokensave-mcp`, benchmark harnesses with `tokensave-benchmarks`, and plugin development specifics with `tokensave-plugins`. Link rather than duplicating their READMEs.
- Update docs when a CLI/core/plugin release changes user-visible behavior. Review stale examples during each release.
- Preserve existing docs URLs and anchors, and coordinate old `/docs/*` redirects with website maintainers.
- Use semantic headings, descriptive links, accessible examples and keyboard-friendly navigation.
- Run `npm ci`, `npm run links`, `npm run check` and `npm run build`.

## Deployment and rollback

CI builds a standalone static site and does not deploy to production. Preview hosting and the `docs.tokensave.dev` domain require authorized maintainer configuration after staging/HTTPS/ownership checks. Before cutover, record the served commit and routing, test search, links, mobile/keyboard use and legacy redirects, and document the host's rollback steps. Restore by redeploying the prior build and routing configuration. Do not alter DNS or retire the prior documentation until explicitly approved and verified.
