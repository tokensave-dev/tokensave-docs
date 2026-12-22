---
title: Configuration
description: Configure project indexing and agent integrations without sharing secrets.
---

TokenSave works with defaults after installation. Keep project-specific indexing choices in `.tokensave/config.json`; machine-wide preferences belong in `~/.tokensave/config.toml`. For release candidates, the default project configuration path is `.tokensave/beta/config.json`. If you [relocate project state](/guides/indexing/#keeping-state-outside-the-repository), edit the `config.json` in the effective state directory. Avoid committing generated database files.

## Project exclusions

TokenSave respects `.gitignore` by default. To add project-specific exclusions, use `.tokensave/config.json`:

```json
{
  "exclude": ["**/build/**", "**/obj/**", "bin/**"]
}
```

Hidden directories are pruned by default. If you intentionally need a hidden source directory, explicitly include it and its descendants:

```json
{
  "include": [".github", ".github/**"]
}
```

Add `.tokensave/` to `.gitignore` so local indexes are not committed.

## Linked worktrees

Starting with 8.0.0-rc.5, project discovery does not use the index of a checkout for a linked Git worktree nested inside it. To let nested worktrees that have no index use the one of this checkout, set `share_with_worktrees` in this checkout's project configuration:

```json
{
  "share_with_worktrees": true
}
```

The default is `false`. Answers from a borrowed index describe the files of this checkout, not those of the worktree. For a worktree outside this checkout, such as one created with `git worktree add ../feature`, project discovery never uses this index. Starting with 8.0.0-rc.6, an MCP server started there without an index can use it when this setting is on. Give that worktree its own index.

This setting covers project discovery. An MCP server started in a worktree without an index can still try [startup fallbacks](/reference/mcp/#which-project-a-call-answers). To make sure that it answers from the worktree, run `tokensave init /path/to/worktree` and start it with `tokensave serve --path /path/to/worktree`. See [Linked worktree indexes](/guides/indexing/#linked-worktree-indexes).

## Agent setup

Use `tokensave install --agent <agent>` to select an integration. Most agent configurations are global by default; `--local` uses project-scoped configuration where supported. For example:

```sh
tokensave install --local --agent opencode
```

Do not put credentials in the project configuration. TokenSave's code index and retrieval run locally; optional public token telemetry is separate. See [privacy](/guides/privacy/) and the maintained [agent integration guide](/integrations/agents/).
