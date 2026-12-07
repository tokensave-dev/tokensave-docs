---
title: Plugins
description: Architecture and current status of TokenSave's native agent plugins in tokensave-plugins.
---

# TokenSave Plugins

The [`tokensave-plugins` repository](https://github.com/tokensave-dev/tokensave-plugins) provides native integrations for AI coding agents, letting you install, update and remove TokenSave through an agent's own plugin or extension manager without hand-editing configuration files.

The released TokenSave CLI's `tokensave install` command remains the supported production path today; see [Agent Integrations](/integrations/agents/) for current setup across all 21 supported agents. Native plugins are not yet published as tagged marketplace releases.

## Current status

| Agent | Integration | Status |
|---|---|---|
| Claude Code | Native plugin | **Preview** (`0.1.0` — see [`claude-code/README.md`](https://github.com/tokensave-dev/tokensave-plugins/blob/main/claude-code/README.md)) |
| OpenAI Codex | Native plugin | Planned |
| GitHub Copilot CLI | Native plugin | Planned |
| Pi | Native extension | Planned |
| Cursor | Native integration | Planned |
| OpenCode | Native plugin | Planned |

The **Claude Code** preview (`claude-code/`) declares a marketplace manifest, plugin manifest, stdio MCP server registration and lifecycle hooks, alongside a preview native Rust binary (`claude-code/native/`) built and tested in CI on Linux, macOS and Windows. Upgrading an existing `tokensave install` setup to the preview plugin currently requires the manual steps documented in [`claude-code/README.md`](https://github.com/tokensave-dev/tokensave-plugins/blob/main/claude-code/README.md#known-limitations).

## Plugin architecture

A TokenSave plugin is a thin, agent-specific adapter that maps an agent's native extension points onto the shared Rust crates without duplicating indexing, search, storage, MCP or hook logic.

```mermaid
flowchart TB
    accTitle: TokenSave native plugin architecture
    accDescr: An AI coding agent installs and loads the TokenSave plugin manifest, sends MCP tool calls through the plugin's MCP registration, and triggers lifecycle hooks. Both MCP calls and hooks invoke the thin native plugin binary. The binary links tokensave-mcp for the MCP server, stdio startup and hook decisions, and tokensave-mcp calls tokensave-core to read and update the repository index in .tokensave.

    agent["Coding agent<br/>Claude Code · Codex · …"]

    subgraph adapter["TokenSave plugin · agent adapter"]
        manifest["Manifest &<br/>packaging"]
        mcpreg["MCP registration<br/>stdio tools"]
        hooks["Lifecycle hooks<br/>& guidance"]
        bin["Native plugin<br/>binary"]
        mcpreg --> bin
        hooks --> bin
    end

    subgraph crates["Shared Rust crates"]
        mcp["tokensave-mcp<br/>serve · tools · hooks"]
        core["tokensave-core<br/>indexing · graph"]
        mcp --> core
    end

    idx[("Repository index<br/>.tokensave/")]

    agent -->|"install / load"| manifest
    agent <-->|"MCP calls"| mcpreg
    agent -->|"events"| hooks
    bin --> mcp
    core <--> idx
```

- **Native packaging:** Declares the agent's manifest and marketplace metadata so installation, updates and removal stay inside the agent's plugin manager.
- **MCP server registration:** Launches the stdio MCP server so code-graph tools (`tokensave_context`, `tokensave_search`, `tokensave_callers` and others) are available in sessions.
- **Lifecycle hooks and guidance:** Connects agent events (pre-tool search routing, prompt bookkeeping, session hooks) and agent-native rules or skills so the agent prefers TokenSave on indexed repositories and falls back cleanly outside them.
- **Thin native entrypoint:** Links [`tokensave-mcp`](https://github.com/tokensave-dev/tokensave-mcp) (including `serve::run` and hook evaluation) and [`tokensave-core`](https://github.com/tokensave-dev/tokensave-core) (`full` language tier) directly, with no host network or telemetry services. See [Core engine & shared crates](/architecture/core/) for repository boundaries.

Plugin compatibility matrices, test harnesses and contributor guidelines live in the [`tokensave-plugins` repository](https://github.com/tokensave-dev/tokensave-plugins).
