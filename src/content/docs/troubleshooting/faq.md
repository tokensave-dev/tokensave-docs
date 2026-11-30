---
title: FAQ
description: Quick answers about TokenSave setup and data.
---

# FAQ

## Where is the index stored?

In the project-local `.tokensave/` directory. Do not commit this generated data; add `.tokensave/` to `.gitignore`.

## Does TokenSave upload my source code?

Indexing and retrieval are local. Optional worldwide token-count telemetry is distinct from repository source; see the [privacy guide](/guides/privacy/).

## How do I refresh the index?

Run `tokensave sync` from the indexed project. See [indexing and freshness](/guides/indexing/) for behavior and options.

## Where are command errors explained?

Run `tokensave doctor` and consult the [troubleshooting guide](/guides/troubleshooting/).
