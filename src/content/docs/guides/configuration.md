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

## Agent setup

Use `tokensave install --agent <agent>` to select an integration. Most agent configurations are global by default; `--local` uses project-scoped configuration where supported. For example:

```sh
tokensave install --local --agent opencode
```

Do not put credentials in the project configuration. TokenSave's code index and retrieval run locally; optional public token telemetry is separate. See [privacy](/guides/privacy/) and the maintained [agent integration guide](/integrations/agents/).
