---
title: Core engine & shared crates
description: How TokenSave splits its engine, MCP layer, CLI, native plugins and benchmark suite across repositories in the tokensave-dev organization.
---

In the **TokenSave 8.0 release candidates**, TokenSave's architecture is split across modular Rust crates and repositories in the [`tokensave-dev`](https://github.com/tokensave-dev) organization so the CLI, native agent plugins and standalone benchmark suite share one engine and one MCP implementation without duplicating code. See [How TokenSave works](/architecture/overview/#inside-the-binary) for how the layers interact at runtime.

- **TokenSave 7.x** (`7.19.1`, the current stable release) compiles the engine, MCP server and CLI into a single `tokensave` crate.
- **TokenSave 8.0.0-rc.5** uses [`tokensave-core` 0.1.8](https://crates.io/crates/tokensave-core/0.1.8) and [`tokensave-mcp` 0.2.5](https://crates.io/crates/tokensave-mcp/0.2.5) from crates.io.

## Shared crates

### `tokensave-core`

[`tokensave-core`](https://github.com/tokensave-dev/tokensave-core) (`0.1.x` on [crates.io](https://crates.io/crates/tokensave-core)) is TokenSave's code intelligence engine:

- Syntactic extraction across [50+ languages](/guides/languages/) (`lite`, `medium` and `full` Cargo feature tiers)
- Cross-file reference resolution with provenance
- The local libSQL code graph, multi-branch indexes and git worktree awareness
- Checkout identity: a worktree is identified by its Git common directory and its top-level folder, so each one keeps its own index ([ADR 0001](https://github.com/tokensave-dev/tokensave-core/blob/main/docs/adr/0001-repository-scoped-engine.md))
- Content-addressed incremental sync
- Graph traversal, lexical symbol search and ranked context assembly

The engine depends on no CLI, MCP protocol layer or specific AI agent. Tree-sitter runtimes and bundled grammars live alongside it in [`tokensave-lite-treesitters`](https://github.com/tokensave-dev/tokensave-lite-treesitters), [`tree-sitter-grammars-rs`](https://github.com/tokensave-dev/tree-sitter-grammars-rs) and [`tree-sitter-runtime-rs`](https://github.com/tokensave-dev/tree-sitter-runtime-rs).

### `tokensave-mcp`

[`tokensave-mcp`](https://github.com/tokensave-dev/tokensave-mcp) (`0.2.x` on [crates.io](https://crates.io/crates/tokensave-mcp)) sits on top of `tokensave-core` and implements the agent-facing protocol and hook layer:

- `mcp`: JSON-RPC 2.0 MCP server over stdio, [tool definitions and handlers](/reference/mcp/), and read-only `tokensave://` resources
- `serve`: the stdio server startup lifecycle (`serve::run`), including project resolution and its fallbacks (linked worktree, registered projects, MCP `initialize` roots), the server registry, the opt-in filesystem watcher and the run loop
- `hooks`: agent lifecycle hook decisions (pre-tool search guidance and the scoped native-search fallback)
- `global_db`: the cross-project registry and token-savings ledger (`~/.tokensave/global.db`)
- `vulnerability`: dependency advisory reachability reporting

Any optional network or CLI-specific capability (worldwide counter telemetry, release checks, online OSV refreshes, `tokensave monitor` feeds and Caveman detection) plugs in through `host_services::HostServices`. Consumers that register none get `NoHostServices`, so `tokensave-mcp` never reaches the network on its own.

## Ecosystem consumers

| Repository | Role |
|---|---|
| [`tokensave-cli`](https://github.com/tokensave-dev/tokensave-cli) | The `tokensave` command-line binary: project management, `tokensave install`, upgrades, token accounting, and `tokensave serve` (adding `auto_init` and CLI host services via `ServeHost`). |
| [`tokensave-plugins`](https://github.com/tokensave-dev/tokensave-plugins) | Official native agent integrations and marketplace metadata, with thin native plugin binaries that link `tokensave-mcp` and `tokensave-core` directly. See [Plugins](/integrations/plugins/). |
| [`tokensave-benchmarks`](https://github.com/tokensave-dev/tokensave-benchmarks) | Standalone reproducible benchmarking suite (`tokensave-bench`) that drives `tokensave-core` and `tokensave-mcp` directly in-process as well as external CLI binaries in isolated environments. |

## API stability

Both `tokensave-core` and `tokensave-mcp` are currently `0.x` crates whose Rust public APIs are **not yet stable** and may change between minor versions. End users should install the [TokenSave CLI](/getting-started/installation/); do not depend on the library crates directly unless you are prepared to track `0.x` API changes. Internal module maps, engine lifecycle notes and Rust API details remain in the [`tokensave-core` architecture docs](https://github.com/tokensave-dev/tokensave-core/blob/main/docs/ARCHITECTURE.md) and the [`tokensave-mcp` repository](https://github.com/tokensave-dev/tokensave-mcp).
