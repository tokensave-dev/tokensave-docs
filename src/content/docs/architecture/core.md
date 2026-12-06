---
title: Core engine
description: The tokensave-core crate — what it contains, which TokenSave versions use it, and how stable its API is.
---

# TokenSave Core

[`tokensave-core`](https://github.com/tokensave-dev/tokensave-core) is TokenSave's code intelligence engine as a separate Rust crate: extraction, reference resolution, the libSQL code graph, incremental sync, graph queries and context assembly. The CLI, the MCP server and agent integrations sit on top of it; the engine depends on none of them. See [How TokenSave works](/architecture/overview/#inside-the-binary) for where it fits.

- **TokenSave 7.x** (the current stable release) compiles the same engine into the `tokensave` crate.
- **TokenSave 8.0** release candidates depend on `tokensave-core` from [crates.io](https://crates.io/crates/tokensave-core). The MCP server, agent hooks and project registry moved at the same time into [`tokensave-mcp`](https://github.com/tokensave-dev/tokensave-mcp), which sits between the CLI and the engine.

The crate's public API is **not yet stable** and may change between versions. To use TokenSave, install the CLI; do not build on `tokensave-core` directly unless you are prepared to follow API changes. Rust API documentation and design notes, including the module map and engine lifecycle, are in the [core repository](https://github.com/tokensave-dev/tokensave-core/blob/main/docs/ARCHITECTURE.md).
