---
title: FAQ
description: Quick answers about TokenSave setup and data.
---

## Where is the index stored?

In the project-local `.tokensave/` directory. Do not commit this generated data; add `.tokensave/` to `.gitignore`.

## Does TokenSave upload my source code?

Indexing and retrieval are local. Optional worldwide token-count telemetry is distinct from repository source; see the [privacy guide](/guides/privacy/).

## How do I refresh the index?

Run `tokensave sync` from the indexed project. See [indexing and freshness](/guides/indexing/) for behavior and options.

## Why does my worktree have no index?

Starting with 8.0.0-rc.5, a linked Git worktree does not use the index of the checkout around it. Run `tokensave init` in the worktree. To let nested worktrees use that index instead, see [Linked worktrees](/guides/configuration/#linked-worktrees).

## Why does my worktree show another branch's symbols?

It is probably using the index of another checkout. This happens when the worktree has no index of its own and:

- it lies inside its main checkout. Versions before 8.0.0-rc.5 always use that index; later ones do so only when that checkout sets `share_with_worktrees`
- an MCP server started in it used one of its [startup fallbacks](/reference/mcp/#which-project-a-call-answers)

Run `tokensave init /path/to/worktree`. To make an MCP server use that index, start it with `tokensave serve --path /path/to/worktree`.

## Where are command errors explained?

Run `tokensave doctor` and consult the [troubleshooting guide](/guides/troubleshooting/).
