---
title: "CLI Reference"
---

A quick-start overview and a detailed reference for public TokenSave CLI commands.

Use `tokensave --debug <command>` to emit structured diagnostics on stderr.
Use `--log-level off|error|warn|info|debug|trace` to select a level or
`TOKENSAVE_LOG` to pass a level to an agent-launched process. Set `log_level`
to the same values in `.tokensave/config.json` for a persistent project default.
CLI flags override the environment, which overrides the project setting. See
[Debug diagnostics](/guides/troubleshooting/#debug-diagnostics) for capture examples.

`tokensave --version --verbose` adds the source commit, build profile, target
and compiler. A build from a Git checkout reports the checked-out commit; a
crates.io install (`cargo install tokensave`) reports the release commit that
Cargo recorded in the published package, with a `-dirty` suffix if the
package was made from uncommitted changes. When neither is available, as in a
source archive without that record, the commit is `unknown`. On 8.0.0-rc.5, the
`install-method` line summarizes the detected installer and its evidence, for
example `cargo (verified record)`.

Use `tokensave tool --help` or `tokensave help tool` for the tool subcommand's
help, and `tokensave tool <name> --help` for a specific tool's parameters.
Place global diagnostics flags before the tool name.

```bash
tokensave --version                # Print the installed version
tokensave --version --verbose      # Include build metadata
tokensave init [path]              # Initialize a new project (full index); without a path, the git root
                                   # (a no-op inside an existing project)
tokensave init --cpu-usage low     # Initialize with a fixed CPU profile (skip the benchmark)
tokensave config benchmark         # Run or reuse the machine-level hardware benchmark
tokensave config benchmark --show  # Show the saved benchmark and settings (never measures)
tokensave config benchmark --force # Measure this machine again
tokensave config benchmark --reset # Delete the saved benchmark
tokensave tune [path] [--dry-run]  # Re-benchmark, save globally, update a pinned cpu_usage
tokensave sync [path]              # Incremental sync; without a path, auto_init may initialize a new repo
tokensave sync --force [path]      # Force a full re-index
tokensave sync --doctor [path]     # Sync and list added/modified/removed files
tokensave verify [path]            # Read-only index integrity and source-stat checks
tokensave verify [path] --deep --json # Full SQLite checks and bounded source hashing
tokensave status [path]            # Show statistics + cost summary
tokensave status [path] --json     # Show statistics (JSON output)
tokensave status --details         # Include node-kind breakdown
tokensave cost [range]             # Token cost summary (default: 7d)
tokensave cost --by-agent          # Cost grouped by supported agent
tokensave cost --by-model          # Cost grouped by model
tokensave cost --by-task           # Cost grouped by task category
tokensave cost --export json|csv   # Export cost data
tokensave gain [--all] [--range R] [--json]   # Tokens saved by MCP calls (default: this project, 30d)
tokensave gain --history           # Tokens saved per day
tokensave gain --by-tool           # Calls and tokens saved per tool
tokensave tool search <query>     # Search symbols via the MCP tool CLI
tokensave grep [--graph=none] COMMAND...   # Run grep, rg or git grep and add index facts to each hit
tokensave tool files --help        # Show indexed-file tool parameters
tokensave tool affected --help     # Show affected-file tool parameters
tokensave install [--agent NAME]   # Configure agent integration
tokensave reinstall                # Refresh settings for all installed agents
tokensave uninstall [--agent NAME] [--local] [--keep-git-hooks] [--dry-run] [--verbose | --quiet]
tokensave purge [--dry-run] [--yes] [--local | --project PATH | --all-projects] [--include-history]   # Uninstall, then delete tokensave's settings, caches and indexes
tokensave serve [--idle-timeout-secs N] [--watch]   # Start MCP server (N: exit after N idle seconds; --watch: opt-in filesystem watcher)
tokensave servers [--json]         # List running servers and the index each one holds
tokensave monitor                  # Live TUI showing MCP calls across all projects
tokensave memory [--clean]         # Per-instance RSS report for all tokensave processes
tokensave upgrade [--source auto|github|crates] [--dry-run] [--standalone] # Upgrade in place or show installer guidance; release candidates need upgrade_prerelease or an interactive yes
tokensave channel [stable|beta]    # Show or switch update channel
tokensave doctor [--agent NAME] [--read-only]  # Check installation health
tokensave doctor --agent antigravity --live-mcp  # Also run a live stdio MCP handshake check
tokensave doctor --caveman [--session-id ID]  # Also check Caveman compatibility; JSON report on stdout
tokensave githooks [on|off] [--local]  # Manage git hooks (--local: this repo only, no core.hooksPath)
tokensave branch add|list|remove|removeall|gc|set-default   # Multi-branch management
tokensave current-counter          # Show per-project token counter
tokensave reset-counter            # Reset per-project token counter
tokensave disable-upload-counter   # Opt out of worldwide counter uploads
tokensave enable-upload-counter    # Re-enable worldwide counter uploads
# TOKENSAVE_TELEMETRY=off or DO_NOT_TRACK=1 turns the counter off for one environment
tokensave state list               # List relocated project state and the project of each
tokensave state prune [--dry-run]  # Delete relocated state whose project directory is gone
tokensave okf validate <dir> [--json] [--strict] [--verbose]  # Check an OKF bundle (v0.3; earlier versions with fallbacks)
tokensave okf export --output <dir> [--project P]  # Export the code index as an OKF bundle (no sync)
tokensave okf import <dir> [--name N] [--replace] [--strict] [--json] [--project P]  # Import a bundle for tokensave_knowledge
tokensave okf list [--json] [--project P]          # List imported bundles
tokensave okf remove <name> [--project P]          # Remove an imported bundle
tokensave scip-compare --index <file.scip> [--rebase-root] [--project P]  # Experimental, read-only
```

Verbose version output includes the build commit, Cargo build profile, target
triple and Rust compiler version. Values unavailable at build time are shown as
`unknown`; source archives without Git metadata may not contain a commit. This
command does not open or initialize a project database.

See [Open Knowledge Format](/reference/okf/) for the `okf` commands, their findings, the export layout and imported knowledge.

`scip-compare` is an experimental, read-only prototype. It appears in CLI help and is disabled by default. Set
`"enable_scip": true` in the project’s `.tokensave/config.json` to enable
comparison. A missing setting or `false` disables it. The command reads a
[SCIP](https://github.com/sourcegraph/scip) index from an external indexer,
such as `rust-analyzer scip` or `scip-typescript`, and prints a JSON report that classifies
the graph's edges as confirmed, contradicted or unverifiable. It also lists
the references the graph lacks, as a dry-run import plan. It never writes the
index. It refuses to run while a sync of the same project is in progress,
and holds the sync lock while it runs. An index whose `project_root` names
another directory needs `--rebase-root`. Each document is checked against the
current sources, including a hash comparison when the SCIP index contains
document text. Stale, unindexed or malformed documents are skipped and
counted. See the
[SCIP evaluation](https://github.com/tokensave-dev/tokensave-cli/blob/main/docs/scip/README.md)
for the format mapping, limits, and write-enabled fixture experiment.

## Dependency advisory reachability

Run these commands from an indexed project, or pass its directory as a positional argument.

```bash
tokensave vuln-reachability --online
tokensave vuln-reachability
```

The first command checks [OSV](https://osv.dev/) and caches the result in the
project database for 24 hours. The second uses the current version inventory
and matching cached data, if available, and reports its age. Only package
ecosystems, names and versions are submitted. OSV receives no project paths
or source code.

The report covers declared Cargo, npm, Python and Go dependencies. It uses
versions from supported lockfiles where available. Go declarations and
manifest-only versions are approximate. npm and Python lockfile matches are
also approximate because they are matched by package name across the workspace. Unresolved versions and local or
overridden dependencies contribute to the unresolved count.

- `reachable` includes a direct indexed call from a project symbol to an affected dependency symbol.
- `imported_not_called` means the index contains a matching import with no matching call.
- `not_reachable` means the index contains no matching import for the supplied symbols.
- `unknown` covers missing symbol metadata or insufficient call evidence.

Results describe the local index and the symbol metadata supplied with each
advisory. Dynamic calls and Go receiver methods can require manual review.
Run `tokensave sync` before checking recently edited code.

## Index facts on search output

`tokensave grep COMMAND...` runs a `grep`, `rg` or `git grep` command and adds what the index knows to each hit. The search command runs unchanged: the flags, the regular expression dialect, the result set and the exit code are its own. The command reads the index directly and needs no MCP server.

```console
$ tokensave grep git grep -n add_one
src/lib.rs:4:pub fn add_one(value: i32) -> i32 {<TAB>#ts [defines add_one (function), 4-6]
src/lib.rs:14:        self.total = add_one(self.total);<TAB>#ts [in Counter::bump, 13-15] [calls add_one, src/lib.rs:4-6]
src/lib.rs:19:    counter.total = add_one(-1);<TAB>#ts [in reset, 18-20] [calls add_one, src/lib.rs:4]
```

Each `path:line:` hit keeps its bytes. The facts follow one tab character (`<TAB>` above) and the marker `#ts`. Each fact is in square brackets. The facts follow the conventions of the text results of `tokensave_search`: a line span is `a-b`, and a kind is in parentheses after the name.

| Fact | Meaning |
|---|---|
| `[in X, a-b]` | The innermost symbol that contains the line, and its lines. |
| `[defines X (kind), a-b]` | A symbol starts on the line. The kind is the name that the index uses, for example `function` or `enum_variant`. |
| `[calls X, file:a-b]` | A call on the line, and the definition that the index resolved it to. The first hit on a definition gives its lines. A later hit gives its first line: `[calls X, file:a]`. |
| `[ambiguous name, n candidates: A, B, C]` | A call that the index could not resolve to one definition. |
| `[uses X, file:a-b]`, `[type_of X, file:a-b]` and other edge kinds | A reference that is not a call. The first word is the kind of the edge in the index. The location follows the same rule as for a call. |
| `[stale]` | The file changed after it was indexed: its modification time is later, or its size is different. A stale file gets no other fact, and a definition in a stale file is named with no location. |

A line with no fact is printed as the search command printed it. This applies to comments outside each symbol and to file types that the index does not parse.

What the command changes, and what it does not:

- `-n` is added when the search command has no line-number flag, because the facts need line numbers.
- Output that has no `path:line:` hits is not changed: `-l`, `-c`, `-q`, `--files`, `--json`, `--heading`, NUL-separated output, colored output (`--color=always`) and context lines.
- `--graph=none` runs the search command as written, with no facts and no added `-n`.
- The exit code is the exit code of the search command. A command that is not `grep`, `rg` or `git grep` is refused with exit code 2.
- The index is opened read-only. The command starts no sync and no migration. When the project has no index, the search command runs as written. When the project has an index that the command cannot read, for example one that needs a migration, the search command also runs as written, and one line on standard error gives the reason: `tokensave grep: no index facts: ...`.

Limits:

- The search command gives no match positions. A hit gets a `calls` fact or a fact of a different edge kind only for a name that the search pattern contains as a whole word, and at most three of them. A search for `add_one` reports the call to `add_one` on a hit line and not the other calls on that line. A pattern such as `add_\w+` names no symbol, so its hits get only `in` or `defines`.
- A filter after the command sees the facts: in `tokensave grep rg -n Name | grep -v Test`, the filter also drops a hit whose facts contain `Test`.
- On a branch that has no index of its own, the facts come from the index that the MCP server uses for that branch. Each file is checked against its index entry, so a file that differs is `stale`.
- A line longer than 1 MiB is copied with no facts.

Run `tokensave sync` to bring a stale file up to date.

## Settings for automatic initialization

| Setting | Where | Effect |
|---|---|---|
| `auto_init` | `~/.tokensave/config.toml` | `true` (default): a git repository with no index is initialized by a pathless `sync` (the `post-commit` and `post-merge` hooks) or by `serve`. `false`: run `tokensave init` yourself. |
| `TOKENSAVE_AUTO_INIT` | environment | Overrides `auto_init` for one run. `0`, `false`, `no`, `off` or empty turn it off; any other value turns it on. |

See [Automatic initialization](/guides/indexing/#automatic-initialization) for the guards that apply. On 8.0.0-rc.5, the project setting `share_with_worktrees` defaults to `false`. Set it to `true` in the enclosing checkout to let uninitialized nested linked worktrees borrow its index. See [Linked worktree indexes](/guides/indexing/#linked-worktree-indexes).

## Settings for tool approvals

| Setting | Where | Effect |
|---|---|---|
| `manage_permissions` | `~/.tokensave/config.toml` | `true` (default) adds read-only approvals where supported. Use `--approve-write-tool NAME` for exact write-tool grants or `--reset-tool-approvals` to restore prompts. `false` preserves user-managed approvals. |
| `TOKENSAVE_MANAGE_PERMISSIONS` | environment | Overrides `manage_permissions` for one run. `0`, `false`, `no`, `off` or empty turn it off; any other value turns it on. |

See [Tool approvals](/integrations/agents/#tool-approvals) for what each agent gets.

## Settings for Caveman cooperation

| Setting | Where | Effect |
|---|---|---|
| `caveman_compatibility` | `~/.tokensave/config.toml` | `false` (default): the MCP instructions never mention Caveman. `true`: when a Caveman skill is installed for a supported agent, the MCP `initialize` instructions ask the agent to keep tokensave results exact. Read when the MCP server starts a session. |
| `TOKENSAVE_CAVEMAN_COMPATIBILITY` | environment | Overrides `caveman_compatibility` for one run. `0`, `false`, `no`, `off` or empty turn it off; any other value turns it on. |

`tokensave init` reports an installed Caveman skill and, while the setting is off, how to turn it on; it never changes the setting. See [Working alongside Caveman](/integrations/agents/#working-alongside-caveman).

## Settings for the state location

| Setting | Where | Effect |
|---|---|---|
| `state_dir` | `~/.tokensave/config.toml` | Unset (default): each project keeps its state in `.tokensave/` at its root. An absolute path, or one starting with `~`: state lives in `<state_dir>/projects/<name>-<hash>/` and nothing is written inside the repository. Read when a tokensave process starts. |
| `TOKENSAVE_STATE_DIR` | environment | Overrides `state_dir`. Empty selects the default layout. |
| `TOKENSAVE_USER_CONFIG_DIR` | environment | Optional absolute directory for machine configuration files and locks. Useful for disposable CLI tests. |

See [Keeping state outside the repository](/guides/indexing/#keeping-state-outside-the-repository) for how existing state is kept and how orphans are reported.

## Settings for the filesystem watcher

| Setting | Where | Effect |
|---|---|---|
| `filesystem_watch_enabled` | `~/.tokensave/config.toml` | `false` (default): `serve` creates no filesystem watcher. `true`: `serve` follows file changes through OS notifications and syncs them. |
| `serve --watch` | command line | Turns the watcher on for one run, whatever `filesystem_watch_enabled` says. |
| `watcher_debounce` | `~/.tokensave/config.toml` | Quiet period before a burst of changes is applied: `"500ms"`, `"2s"` (default), `"1m"`. Clamped to 50 ms – 60 s. Read only when the watcher is on. |

See [Opt-in filesystem watcher](/guides/indexing/#opt-in-filesystem-watcher) for scope, bounds and platform limits.

## Detailed command reference

This reference tracks [stable 7.19.1](https://github.com/tokensave-dev/tokensave-cli/blob/v7.19.1/src/cli.rs) and identifies differences in [8.0.0-rc.5](https://github.com/tokensave-dev/tokensave-cli/blob/v8.0.0-rc.5/src/cli.rs). Run `tokensave --help` and `tokensave COMMAND --help` to confirm the options in your installation. Square brackets denote optional arguments; uppercase placeholders are values to replace. Run project commands from the repository root unless passing an explicit project path. Quote paths containing spaces on all platforms. Internal hooks and worker commands are deliberately excluded from the public interface.

### Command index

- [`build-context`](#tokensave-build-context)
- [`dotnet`](#tokensave-dotnet)
- [`graphify-export`](#tokensave-graphify-export)
- [`scip-compare`](#tokensave-scip-compare)
- [`okf`](#tokensave-okf)
- [`integrity-check`](#tokensave-integrity-check)
- [`verify`](#tokensave-verify)
- [`grep`](#tokensave-grep)
- [`init`](#tokensave-init)
- [`config`](#tokensave-config)
- [`tune`](#tokensave-tune)
- [`sync`](#tokensave-sync)
- [`status`](#tokensave-status)
- [`tool`](#tokensave-tool)
- [`install`](#tokensave-install)
- [`reinstall`](#tokensave-reinstall)
- [`uninstall`](#tokensave-uninstall)
- [`purge`](#tokensave-purge)
- [`serve`](#tokensave-serve)
- [`servers`](#tokensave-servers)
- [`vuln-reachability`](#tokensave-vuln-reachability)
- [`upgrade`](#tokensave-upgrade)
- [`channel`](#tokensave-channel)
- [`current-counter`](#tokensave-current-counter)
- [`reset-counter`](#tokensave-reset-counter)
- [`disable-upload-counter`](#tokensave-disable-upload-counter)
- [`enable-upload-counter`](#tokensave-enable-upload-counter)
- [`gitignore`](#tokensave-gitignore)
- [`githooks`](#tokensave-githooks)
- [`audit-edges`](#tokensave-audit-edges)
- [`clean`](#tokensave-clean)
- [`doctor`](#tokensave-doctor)
- [`cost`](#tokensave-cost)
- [`discover`](#tokensave-discover)
- [`bench`](#tokensave-bench)
- [`gain`](#tokensave-gain)
- [`monitor`](#tokensave-monitor)
- [`memory`](#tokensave-memory)
- [`state`](#tokensave-state)
- [`profile`](#tokensave-profile)
- [`quality-diff`](#tokensave-quality-diff)
- [`branch`](#tokensave-branch)
- [`wipe`](#tokensave-wipe)
- [`list`](#tokensave-list)

### tokensave build-context

Inspect explicit source membership in a compilation database

```text
tokensave build-context [--project PROJECT] --database DATABASE [--scope SCOPE] [--node-id NODE_ID] [--depth DEPTH] [--dependencies] [--source SOURCE] [--offset OFFSET]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--project PROJECT` | Indexed project root | Optional |
| `--database DATABASE` | Project-relative compilation database or .csproj path | Required |
| `--scope SCOPE` | MSBuild configuration and target framework, for example Debug/net8.0 | Optional |
| `--node-id NODE_ID` | Limit results to indexed dependents of this node | Optional |
| `--depth DEPTH` | Maximum number of dependency hops within selected source files | Optional; Requires `--node-id` |
| `--dependencies` | Follow dependencies instead of dependents | Off unless supplied; Requires `--node-id` |
| `--source SOURCE` | Report membership of one project-relative source path | Optional; Conflicts with `--node-id` |
| `--offset OFFSET` | Skip the first N results when paging through output. | Default: `0` |

**Example**

```bash
tokensave build-context --database compile_commands.json
```

### tokensave dotnet

Query indexed C# syntax, resources and configuration keys

```text
tokensave dotnet <KIND> [--project PROJECT] [--path PATH] [--name NAME] [--language LANGUAGE] [--offset OFFSET] [--limit LIMIT]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `KIND` | Select the C# query kind; use command help for the installed version's accepted values. | Required; See `--help` for accepted values |
| `--project PROJECT` | Project root (default: discover from current directory) | Optional |
| `--path PATH` | Indexed file or directory prefix within the project | Optional |
| `--name NAME` | Exact syntax target, resource key, or string category | Optional; Alias: `--category` |
| `--language LANGUAGE` | Source language filter (csharp) | Optional |
| `--offset OFFSET` | Skip the first N results when paging through output. | Default: `0` |
| `--limit LIMIT` | Maximum number of results to return. | Default: `tokensave::dotnet::DEFAULT_LIMIT` |

**Example**

```bash
tokensave dotnet --help
```

### tokensave graphify-export

Export one indexed file as an experimental Graphify snapshot (no sync)

```text
tokensave graphify-export [--project PROJECT] --file FILE --output OUTPUT [--max-nodes MAX_NODES] [--max-edges MAX_EDGES]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--project PROJECT` | Project root (default: discover from current directory) | Optional |
| `--file FILE` | Repository-relative source file using / separators | Required |
| `--output OUTPUT` | New output JSON path; existing files are refused | Required |
| `--max-nodes MAX_NODES` | Maximum nodes included in the exported snapshot. | Default: `1000` |
| `--max-edges MAX_EDGES` | Maximum edges included in the exported snapshot. | Default: `5000` |

**Example**

```bash
tokensave graphify-export --file src/main.rs --output graph.json
```

### tokensave scip-compare

Compare a SCIP index with the graph, read-only (experimental, no sync)

```text
tokensave scip-compare [--project PROJECT] --index INDEX [--rebase-root] [--max-index-mib MAX_INDEX_MIB] [--samples SAMPLES]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--project PROJECT` | Project root (default: discover from current directory) | Optional |
| `--index INDEX` | SCIP index file produced by an external indexer | Required |
| `--rebase-root` | Accept an index whose project_root names another directory; documents are still verified against this checkout | Off unless supplied |
| `--max-index-mib MAX_INDEX_MIB` | Refuse indexes larger than this many MiB | Default: `256` |
| `--samples SAMPLES` | Examples kept per report category (max 1000) | Default: `20` |

**Example**

```bash
tokensave scip-compare --index index.scip
```

### tokensave okf

Validate, export and import Open Knowledge Format (OKF v0.3) bundles

```text
tokensave okf <subcommand>
```

Subcommands: [`validate`](#tokensave-okf-validate), [`export`](#tokensave-okf-export), [`import`](#tokensave-okf-import), [`list`](#tokensave-okf-list), [`remove`](#tokensave-okf-remove).

**Example**

```bash
tokensave okf --help
```

### tokensave okf validate

Check a bundle against the OKF v0.3 conformance rules

Exits 0 when the bundle is conformant, 1 when it is not (or, with
`--strict`, when there are warnings). Reads only the bundle.

```text
tokensave okf validate <PATH> [--json] [--strict] [--verbose]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `PATH` | Bundle directory | Required |
| `--json` | Output the report as JSON | Off unless supplied |
| `--strict` | Treat warnings as failures | Off unless supplied |
| `--verbose` | Also list info findings such as broken links (always in JSON) | Off unless supplied |

**Example**

```bash
tokensave okf validate ./knowledge --strict
```

### tokensave okf export

Export the code index as an OKF bundle (read-only; no sync)

```text
tokensave okf export [--project PROJECT] --output OUTPUT [--max-files MAX_FILES] [--max-symbols MAX_SYMBOLS] [--max-links MAX_LINKS]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--project PROJECT` | Project root (default: discover from current directory) | Optional |
| `--output OUTPUT` | New bundle directory; an existing path is refused | Required |
| `--max-files MAX_FILES` | Refuse indexes with more source files than this | Default: `20_000` |
| `--max-symbols MAX_SYMBOLS` | Symbols listed per file; the rest are counted only | Default: `500` |
| `--max-links MAX_LINKS` | Refuse indexes with more file-to-file dependencies than this | Default: `200_000` |

**Example**

```bash
tokensave okf export --output ./knowledge-export
```

### tokensave okf import

Import a bundle so the MCP server can search it

Copies the bundle into the project's state directory and validates
the copy. Bundles that are not conformant are imported best-effort
unless `--strict` is given. The code index is not changed.

```text
tokensave okf import <PATH> [--project PROJECT] [--name NAME] [--replace] [--strict] [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `PATH` | Bundle directory | Required |
| `--project PROJECT` | Project root (default: discover from current directory) | Optional |
| `--name NAME` | Name for the imported bundle (default: the directory name) | Optional |
| `--replace` | Replace an imported bundle with the same name | Off unless supplied |
| `--strict` | Refuse bundles that are not conformant | Off unless supplied |
| `--json` | Output the result as JSON | Off unless supplied |

**Example**

```bash
tokensave okf import ./knowledge --strict
```

### tokensave okf list

List the imported bundles of a project

```text
tokensave okf list [--project PROJECT] [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--project PROJECT` | Project root (default: discover from current directory) | Optional |
| `--json` | Output as JSON | Off unless supplied |

**Example**

```bash
tokensave okf list --json
```

### tokensave okf remove

Remove an imported bundle

```text
tokensave okf remove <NAME> [--project PROJECT]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `NAME` | Name of the imported bundle | Required |
| `--project PROJECT` | Project root (default: discover from current directory) | Optional |

**Example**

```bash
tokensave okf remove --help
```

Review the selected scope before running this operation. Removal can affect persisted state or integrations; do not use it as a routine sync operation.

### tokensave integrity-check

Check a database file without recovery or migrations; saves sidecar diagnostics

```text
tokensave integrity-check <DATABASE> [--full] [--status]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `DATABASE` | Database file to inspect. | Required |
| `--full` | Cross-check SQLite indexes as well as B-tree structure | Off unless supplied |
| `--status` | Show the last saved result without running a check | Off unless supplied |

**Example**

```bash
tokensave integrity-check ./.tokensave/tokensave.db --status
```

### tokensave verify

Check index integrity without changing it

```text
tokensave verify [PATH] [--deep] [--repair] [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `PATH` | Project path (default: current directory) | Optional |
| `--deep` | Check SQLite integrity and source content hashes | Off unless supplied |
| `--repair` | Reserved: incremental repair is not yet implemented | Off unless supplied |
| `--json` | Output stable JSON diagnostics | Off unless supplied |

**Example**

```bash
tokensave verify --deep --json
```

### tokensave grep

Run grep, rg or git grep and add index facts to each hit

The search command runs unchanged, with its own flags and exit code.
Each `path:line:` hit keeps its bytes and gains a tab and a `#ts`
suffix with what the index knows about that line.

```text
tokensave grep [--graph SPEC] <COMMAND>
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--graph SPEC` | `none` prints the search output with no index facts | Optional |
| `COMMAND` | The search command: `grep ...`, `rg ...` or `git grep ...` | Required |

**Example**

```bash
tokensave grep rg -n main src
```

### tokensave init

Initialize a new TokenSave project (full index)

```text
tokensave init [PATH] [--skip-folder SKIP_FOLDERS] [--git-hook] [--no-git-hook] [--cpu-usage CPU_USAGE]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `PATH` | Project path (default: current directory) | Optional |
| `--skip-folder SKIP_FOLDERS` | Folders to skip during indexing (can be repeated) | Repeatable / multiple values |
| `--git-hook` | Install this repository's own git hooks without asking (#455) | Off unless supplied; Conflicts with `--no-git-hook` |
| `--no-git-hook` | Do not offer this repository's own git hooks | Off unless supplied |
| `--cpu-usage CPU_USAGE` | CPU usage profile to pin in `.tokensave/config.json` for this project (default: follow the global hardware benchmark, measured once per machine; see `tokensave config benchmark`) | Optional; See `--help` for accepted values |

**Example**

```bash
tokensave init --skip-folder generated
```

### tokensave config

Global (machine-level) settings in ~/.tokensave

```text
tokensave config <subcommand>
```

Subcommands: [`benchmark`](#tokensave-config-benchmark).

**Example**

```bash
tokensave config --help
```

### tokensave config benchmark

Show, run, or reset the machine-level hardware benchmark

The benchmark measures CPUs, memory and parallel speedup once per
machine and saves the recommended CPU usage profile in
~/.tokensave/benchmark.toml. Every project without its own
`cpu_usage` uses it. Without a flag, a valid saved result is reused
and the benchmark runs only when none exists.

```text
tokensave config benchmark [--force] [--show] [--reset] [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--force` | Measure again even when a valid result is saved | Off unless supplied |
| `--show` | Print the saved result and settings without measuring | Off unless supplied |
| `--reset` | Delete the saved result; the next `tokensave init` measures again | Off unless supplied |
| `--json` | Output as JSON | Off unless supplied |

**Example**

```bash
tokensave config benchmark --show
```

### tokensave tune

Benchmark this machine again and update the project's CPU usage profile

Measures CPUs, memory and parallel speedup, saves the result as the
global hardware benchmark (see `tokensave config benchmark`), and
updates a `cpu_usage` this project pins in `.tokensave/config.json`.

```text
tokensave tune [PATH] [--dry-run] [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `PATH` | Project path (default: current directory) | Optional |
| `--dry-run` | Print the recommendation without changing the config | Off unless supplied |
| `--json` | Output as JSON | Off unless supplied |

**Example**

```bash
tokensave tune --dry-run
```

### tokensave sync

Incremental sync (project must already be initialized with `tokensave init`)

```text
tokensave sync [PATH] [--force] [--skip-folder SKIP_FOLDERS] [--doctor] [--verbose]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `PATH` | Project path (default: current directory) | Optional |
| `--force` (`-f`) | Force a full re-index | Off unless supplied |
| `--skip-folder SKIP_FOLDERS` | Folders to skip during indexing (can be repeated) | Repeatable / multiple values |
| `--doctor` | List added, modified, and removed files after sync | Off unless supplied |
| `--verbose` (`-v`) | Print per-phase diagnostics (file counts, timings) to help debug slow syncs | Off unless supplied |

**Example**

```bash
tokensave sync --doctor
```

### tokensave status

Show project statistics

```text
tokensave status [PATH] [--json] [--short] [--details] [--runtime]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `PATH` | Project path (default: current directory) | Optional |
| `--json` (`-j`) | Output as JSON | Off unless supplied |
| `--short` (`-s`) | Show only the header (version, tokens, sync times) | Off unless supplied |
| `--details` (`-d`) | Show node-kind breakdown | Off unless supplied |
| `--runtime` | Capture a runtime telemetry snapshot (PID, RSS, CPU%, DB / WAL sizes) — useful when reporting unexpected resource use (#80). | Off unless supplied |

**Example**

```bash
tokensave status --details
```

### tokensave tool

Invoke an MCP tool from the CLI (e.g. `tokensave tool search foo`).

Run `tokensave tool` (no name) to list every available tool.
Run `tokensave tool <name> --help` to see that tool's parameters.

```text
tokensave tool [TOOL_AND_ARGS]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `TOOL_AND_ARGS` | Optional MCP tool name (with or without the `tokensave_` prefix), followed by tool arguments. Omit the name to list all tools. Tool flags include `--json`, `--project <path>`, `--args <json>`, and `-h`/`--help`. Values starting with `@` are read from a file. | Repeatable / multiple values |

**Example**

```bash
tokensave tool search main
```

### tokensave install

Configure agent integration (MCP server, permissions, hooks, prompt rules)

Alias: `tokensave claude-install`.

```text
tokensave install [--agent AGENT] [--git-hook GIT_HOOK] [--local] [--approve-write-tool APPROVE_WRITE_TOOLS] [--reset-tool-approvals]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--agent AGENT` | Agent to configure (auto-detects if omitted, prompts interactively when several are detected). Repeat the flag to install several agents in a single run, e.g. `tokensave install --agent claude --agent cursor` (#640). | Repeatable / multiple values |
| `--git-hook GIT_HOOK` | Whether to install git `post-commit` + `post-merge` hooks that run `tokensave sync` after each commit and after `git pull` (plus a `post-checkout` hook for fresh clones/branch tracking). `default` preserves the interactive prompt (or silent skip on non-TTY). `yes` installs without asking; `no` skips without asking. Both install into the **current repository** (#506). `global` instead claims `core.hooksPath`, a single machine-wide setting that forces one hook directory on every repository — which also takes the slot from every other hook installer, so `git lfs install --local`, husky and pre-commit will fail while it is held. | Default: `default`; See `--help` for accepted values |
| `--local` | Install into the current project's config instead of the user's global config. Only supported for agents with a project-scoped config (claude, cursor, droid, gemini, zed, opencode, roo-code, kiro, auggie, plank). | Off unless supplied |
| `--approve-write-tool APPROVE_WRITE_TOOLS` | Auto-approve an exact write-capable MCP tool. Repeat to select multiple tools. | Repeatable / multiple values; Conflicts with `--reset-tool-approvals` |
| `--reset-tool-approvals` | Replace existing TokenSave write grants and whole-server trust with safe defaults. | Off unless supplied; Alias: `--explicit-permissions` |

**Example**

```bash
tokensave install --agent claude --git-hook no
```

### tokensave reinstall

Refresh settings for all already-installed agents

```text
tokensave reinstall [--approve-write-tool APPROVE_WRITE_TOOLS] [--reset-tool-approvals]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--approve-write-tool APPROVE_WRITE_TOOLS` | Auto-approve an exact write-capable MCP tool. Repeat to select multiple tools. | Repeatable / multiple values; Conflicts with `--reset-tool-approvals` |
| `--reset-tool-approvals` | Replace existing TokenSave write grants and whole-server trust with safe defaults. | Off unless supplied; Alias: `--explicit-permissions` |

**Example**

```bash
tokensave reinstall --reset-tool-approvals
```

### tokensave uninstall

Disconnect TokenSave integrations while preserving the executable and data

Use `tokensave purge` to review data deletion, or your original installer
(for example, `cargo uninstall tokensave`) to remove the executable.

Alias: `tokensave claude-uninstall`.

```text
tokensave uninstall [--agent AGENT] [--local] [--keep-git-hooks] [--dry-run] [--verbose] [--quiet]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--agent AGENT` | Agent to remove (removes all if omitted) | Optional |
| `--local` | Remove the project-scoped install from the current directory instead of the global config. | Off unless supplied |
| `--keep-git-hooks` | Leave tokensave's global git hooks in place. Without this, a global uninstall removes them, so a later commit cannot recreate an index (#420). | Off unless supplied |
| `--dry-run` | Preview affected paths and operations without writing anything. | Off unless supplied; Conflicts with `--quiet` |
| `--verbose` (`-v`) | Include affected paths in progress output. | Off unless supplied; Conflicts with `--quiet` |
| `--quiet` (`-q`) | Suppress routine progress and keep errors and executable guidance. | Off unless supplied |

**Example**

```bash
tokensave uninstall --dry-run
```

Review the selected scope before running this operation. Removal can affect persisted state or integrations; do not use it as a routine sync operation.

### tokensave purge

Remove agent integrations and delete tokensave's settings, caches and indexes

Does everything `uninstall` does, then deletes the data tokensave owns
in the chosen scope. Without a scope flag it purges global state:
agent integrations, global git hooks, and the settings and caches in
~/.tokensave. `--local` and `--project` purge project indexes instead;
`--all-projects` purges global state and every registered project.
The token-savings history is kept unless `--include-history` is given.
The plan is shown before anything changes, and the tokensave
executable itself is never removed.

```text
tokensave purge [--dry-run] [--yes] [--local] [--project PATH] [--all-projects] [--include-history]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--dry-run` | Show what would be removed and exit without changing anything | Off unless supplied |
| `--yes` (`-y`) | Do not ask for confirmation (required when stdin is not a terminal) | Off unless supplied |
| `--local` | Purge only the project containing the current directory | Off unless supplied |
| `--project PATH` | Purge only this project (repeat for several) | Repeatable / multiple values; Conflicts with `--all-projects` |
| `--all-projects` | Purge global state and every project in the global registry | Off unless supplied |
| `--include-history` | Also delete the token-savings history (global.db), which cannot be rebuilt | Off unless supplied |

**Example**

```bash
tokensave purge --dry-run --all-projects
```

Review the selected scope before running this operation. Removal can affect persisted state or integrations; do not use it as a routine sync operation.

### tokensave serve

Start MCP server over stdio

```text
tokensave serve [--path PATH] [--timings] [--idle-timeout-secs N] [--watch]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--path PATH` (`-p`) | Project path | Optional |
| `--timings` | Annotate every `tools/call` response with `_meta.duration_us`, reporting the handler's pure execution time in microseconds. Useful for profiling index work vs. JSON-RPC / stdio overhead. | Off unless supplied |
| `--idle-timeout-secs N` | Exit after this many seconds with no request (#436) Off by default, which keeps today's indefinite lifetime. Turn it on when a host leaks servers — one per subagent, none of them exiting, because the host never closes their stdin so the EOF that would stop them never arrives. Only safe if your host starts a fresh server when a tool is called after an idle exit; probe that before relying on it. The deadline is only ever checked while the server is waiting for a request, so it cannot interrupt one. | Optional |
| `--watch` | Watch the project for file changes and sync them as they happen (#937) Off by default. Turns on the opt-in filesystem watcher for this run, as `filesystem_watch_enabled = true` in `~/.tokensave/config.toml` does for every run. The on-demand staleness check keeps running either way. | Off unless supplied |

**Example**

```bash
tokensave serve --watch
```

### tokensave servers

List running `tokensave serve` processes and the index each one holds

`serve` keeps an exclusive handle on its database for the life of the
process, so an indexed directory cannot be deleted while a client has a
server up — on Windows that is a hard block. This answers which process
holds which index. It deliberately does not stop anything: MCP clients
restart their servers, so a stop the host undoes is a trap that looks
like a fix (#421).

```text
tokensave servers [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--json` | Emit JSON, matching the `~/.tokensave/servers/<pid>.json` entries | Off unless supplied |

**Example**

```bash
tokensave servers --json
```

### tokensave vuln-reachability

Review dependency advisories and local call evidence

```text
tokensave vuln-reachability [PATH] [--online]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `PATH` | Initialized project path (default: discover from the current directory) | Optional |
| `--online` | Send declared dependency package names and versions to OSV if the cache needs a refresh | Off unless supplied |

**Example**

```bash
tokensave vuln-reachability
```

### tokensave upgrade

Upgrade TokenSave in place or show instructions for its installer

```text
tokensave upgrade [--standalone] [--source SOURCE] [--dry-run] [--kill]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--standalone` | Verify and upgrade a standalone binary downloaded from GitHub | Off unless supplied |
| `--source SOURCE` | Select the release source (default: auto) | Required; See `--help` for accepted values |
| `--dry-run` | Show installer evidence and the proposed action without making changes | Off unless supplied |
| `--kill` | Kill other running tokensave processes without asking | Off unless supplied |

**Example**

```bash
tokensave upgrade --dry-run
```

### tokensave channel

Show or switch the update channel (stable or beta)

```text
tokensave channel [--standalone] [CHANNEL]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--standalone` | Verify and switch a standalone binary downloaded from GitHub | Off unless supplied; Requires `CHANNEL` |
| `CHANNEL` | Target channel: "stable" or "beta" (omit to show current) | Optional |

**Example**

```bash
tokensave channel
```

### tokensave current-counter

Show the resettable project-local token counter

```text
tokensave current-counter [--path PATH]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--path PATH` (`-p`) | Project path (default: current directory) | Optional |

**Example**

```bash
tokensave current-counter
```

### tokensave reset-counter

Reset the project-local token counter to zero

```text
tokensave reset-counter [--path PATH]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--path PATH` (`-p`) | Project path (default: current directory) | Optional |

**Example**

```bash
tokensave reset-counter
```

### tokensave disable-upload-counter

Disable uploading token counts to the worldwide counter

```text
tokensave disable-upload-counter
```

**Example**

```bash
tokensave disable-upload-counter
```

### tokensave enable-upload-counter

Enable uploading token counts to the worldwide counter

```text
tokensave enable-upload-counter
```

**Example**

```bash
tokensave enable-upload-counter
```

### tokensave gitignore

Show or change whether .gitignore rules are respected during indexing

```text
tokensave gitignore [--path PATH] [ACTION]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--path PATH` (`-p`) | Project path (default: current directory) | Optional |
| `ACTION` | "on" to enable, "off" to disable, omit to show current setting | Optional |

**Example**

```bash
tokensave gitignore
```

### tokensave githooks

Show or remove the global git hooks tokensave installs

```text
tokensave githooks [ACTION] [--local] [--path PATH]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `ACTION` | "off" to remove tokensave's git hooks, "on" to install them, omit to show what is currently installed | Optional |
| `--local` | Act on this repository's own hooks instead of the global ones (#455) Global hooks work by claiming `core.hooksPath`, which is a single machine-wide setting: it forces one hook directory on every repository and makes git ignore each one's `.git/hooks`. Use `--local` when your projects need different tooling. No git config is touched, so other repositories are unaffected. | Off unless supplied |
| `--path PATH` | Repository to act on with `--local` (default: current directory) | Optional |

**Example**

```bash
tokensave githooks --local
```

### tokensave audit-edges

Audit bare-name resolution quality over the built index

Counts cross-file edges resolved through the bare-name path whose
target is the sole symbol of that name — the population the
reachability gate governs. Read it comparatively: index a tree at two
commits and diff the counts. Unlike a production-to-`tests/` count it
also sees phantoms landing inside production, and needs no
test/production classification, so it is not sensitive to layout.

```text
tokensave audit-edges [--top TOP] [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--top TOP` | How many of the most-collided targets to list | Default: `10` |
| `--json` | Output as JSON | Off unless supplied |

**Example**

```bash
tokensave audit-edges --top 5 --json
```

### tokensave clean

Remove stale TokenSave project registrations

```text
tokensave clean [--global] [--project PROJECT] [--dry-run] [--yes]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--global` | Inspect registrations across all repositories | Off unless supplied |
| `--project PROJECT` | Limit global cleanup to a single registered project path | Optional; Requires `--global` |
| `--dry-run` | Print eligible items without changing data | Off unless supplied |
| `--yes` | Remove all eligible items in scope without prompting | Off unless supplied |

**Example**

```bash
tokensave clean --global --dry-run
```

Review the selected scope before running this operation. Removal can affect persisted state or integrations; do not use it as a routine sync operation.

### tokensave doctor

Check tokensave installation, configuration, and agent integration

```text
tokensave doctor [--agent AGENT] [--read-only] [--live-mcp] [--caveman] [--session-id SESSION_ID]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--agent AGENT` | Check only this agent (default: all agents) | Optional |
| `--read-only` | Inspect local state without repairs, database opens, or live probes | Off unless supplied |
| `--live-mcp` | Run a live stdio MCP handshake (`initialize`, `tools/list`, and `tokensave_status` when indexed) against supported agent configs (from 8.0.0-rc.3) | Off unless supplied; Conflicts with `--read-only` |
| `--caveman` | Also check Caveman compatibility (read-only) and print the per-agent report as JSON on stdout | Off unless supplied |
| `--session-id SESSION_ID` | Claude Code session whose Caveman mode to report; never inferred | Optional; Requires `--caveman` |

**Example**

```bash
tokensave doctor --read-only
```

### tokensave cost

Token cost summary from supported local agent sessions

```text
tokensave cost [RANGE] [--by-agent] [--by-model] [--by-task] [--export EXPORT]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `RANGE` | Time range: "today", "7d", "30d", "month", or "all" | Default: `7d` |
| `--by-agent` | Group by agent (Droid, Claude, etc.) | Off unless supplied |
| `--by-model` | Group by model | Off unless supplied |
| `--by-task` | Group by task category | Off unless supplied |
| `--export EXPORT` | Export format: csv or json | Optional |

**Example**

```bash
tokensave cost 30d --by-agent
```

### tokensave discover

Find navigation turns a tokensave query could have served more cheaply

```text
tokensave discover [--since SINCE] [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--since SINCE` | Time range: "today", "7d", "30d", "month", or "all" | Default: `30d` |
| `--json` | Output as JSON | Off unless supplied |

**Example**

```bash
tokensave discover --since 7d --json
```

### tokensave bench

Run a reproducible retrieval benchmark against the current project. Multi-repository retrieval, MCP round-trip, indexing and micro-benchmark suites live in the standalone [`tokensave-benchmarks`](https://github.com/tokensave-dev/tokensave-benchmarks) repository.

```text
tokensave bench [--queries QUERIES] [--json] [--path PATH] [--max-nodes MAX_NODES]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--queries QUERIES` | Path to a TOML query file (defaults to the shipped default set). | Optional |
| `--json` | Output as JSON instead of the colored console table. | Off unless supplied |
| `--path PATH` (`-p`) | Project path (default: current directory). | Optional |
| `--max-nodes MAX_NODES` | Max nodes per query (default: 20). | Default: `20` |

**Example**

```bash
tokensave bench --max-nodes 10
```

### tokensave gain

Show token savings (and dollar estimates) recorded in the global ledger.

```text
tokensave gain [--all] [--history] [--by-tool] [--range RANGE] [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--all` (`-a`) | Show all projects (default: only the current project). | Off unless supplied |
| `--history` | Print per-day history instead of a single total. | Off unless supplied |
| `--by-tool` | Print calls and tokens saved per tool instead of a single total. | Off unless supplied; Conflicts with `--history` |
| `--range RANGE` | Time range: "today", "7d", "30d", "month", or "all" (default: "30d"). | Default: `30d` |
| `--json` | Output as JSON. | Off unless supplied |

**Example**

```bash
tokensave gain --all --by-tool
```

### tokensave monitor

Live token savings monitor (global, all projects)

```text
tokensave monitor
```

**Example**

```bash
tokensave monitor
```

### tokensave memory

Report memory usage of all tokensave instances on this machine (#253 diagnostics)

```text
tokensave memory [--clean]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--clean` | Purge slots left behind by dead processes | Off unless supplied |

**Example**

```bash
tokensave memory
```

### tokensave state

List or prune project state kept under a base state directory
(`TOKENSAVE_STATE_DIR` or `state_dir`, #919)

```text
tokensave state <subcommand>
```

Subcommands: [`list`](#tokensave-state-list), [`prune`](#tokensave-state-prune).

**Example**

```bash
tokensave state --help
```

### tokensave state list

List relocated project state directories and the project each belongs to

```text
tokensave state list
```

**Example**

```bash
tokensave state list
```

### tokensave state prune

Delete relocated state whose project directory no longer exists

Only directories with a recorded origin whose project root is gone
are removed. State under a project root (`.tokensave/`) is never
touched.

```text
tokensave state prune [--dry-run]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--dry-run` | List what would be deleted without deleting anything | Off unless supplied |

**Example**

```bash
tokensave state prune --dry-run
```

Review the selected scope before running this operation. Removal can affect persisted state or integrations; do not use it as a routine sync operation.

### tokensave profile

Opt-in performance profiling: status, reports and sanitized export (#754)

```text
tokensave profile <subcommand>
```

Subcommands: [`share`](#tokensave-profile-share), [`status`](#tokensave-profile-status), [`enable`](#tokensave-profile-enable), [`disable`](#tokensave-profile-disable), [`report`](#tokensave-profile-report), [`analyze`](#tokensave-profile-analyze), [`slow-queries`](#tokensave-profile-slow-queries), [`export`](#tokensave-profile-export), [`reset`](#tokensave-profile-reset).

**Example**

```bash
tokensave profile --help
```

### tokensave profile share

Manage separate consent for sanitized performance data sharing

```text
tokensave profile share <subcommand>
```

Subcommands: [`status`](#tokensave-profile-share-status), [`enable`](#tokensave-profile-share-enable), [`disable`](#tokensave-profile-share-disable), [`preview`](#tokensave-profile-share-preview).

**Example**

```bash
tokensave profile share --help
```

### tokensave profile share status

Show consent, destination availability, last upload and next due time

```text
tokensave profile share status
```

**Example**

```bash
tokensave profile share status
```

### tokensave profile share enable

Explicitly consent after reviewing the destination, policy and payload

```text
tokensave profile share enable
```

**Example**

```bash
tokensave profile share enable --help
```

### tokensave profile share disable

Revoke consent for subsequent uploads

```text
tokensave profile share disable
```

**Example**

```bash
tokensave profile share disable
```

### tokensave profile share preview

Print exactly the sanitized JSON payload (the same as profile export)

```text
tokensave profile share preview
```

**Example**

```bash
tokensave profile share preview
```

### tokensave profile status

Show the profiling mode, storage use, recorded samples and overhead

```text
tokensave profile status
```

**Example**

```bash
tokensave profile status
```

### tokensave profile enable

Enable local profiling for new tokensave processes (sharing has separate consent)

```text
tokensave profile enable [--detailed] [--for DURATION]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--detailed` | Collect detailed data; falls back to light after `--for` | Off unless supplied |
| `--for DURATION` | How long detailed mode lasts, e.g. 2h or 1d (default: 24h) | Optional; Requires `--detailed` |

**Example**

```bash
tokensave profile enable --detailed --for 2h
```

### tokensave profile disable

Disable profiling (recorded data is kept until `profile reset`)

```text
tokensave profile disable
```

**Example**

```bash
tokensave profile disable
```

### tokensave profile report

Report recorded latency by operation, ranked by cumulative time

```text
tokensave profile report [--mcp] [--database] [--indexing] [--since SINCE] [--engine ENGINE] [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--mcp` | Only MCP phases and per-tool invocations | Off unless supplied |
| `--database` | Only database operations | Off unless supplied |
| `--indexing` | Only index, sync and run-size series | Off unless supplied |
| `--since SINCE` | Window to include, e.g. 30m, 24h or 7d | Default: `24h` |
| `--engine ENGINE` | Only this engine (e.g. libsql) | Optional |
| `--json` | Output as JSON | Off unless supplied |

**Example**

```bash
tokensave profile report --mcp --since 24h
```

### tokensave profile analyze

Rank bottlenecks by cumulative impact, with evidence and N+1 candidates

```text
tokensave profile analyze [--since SINCE] [--top TOP] [--json]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--since SINCE` | Window to include, e.g. 24h or 7d | Default: `7d` |
| `--top TOP` | Number of findings to show per engine | Default: `10` |
| `--json` | Output as JSON (all findings) | Off unless supplied |

**Example**

```bash
tokensave profile analyze --top 5
```

### tokensave profile slow-queries

List operations with executions at or above the slow threshold

```text
tokensave profile slow-queries [--since SINCE]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--since SINCE` | Window to include, e.g. 30m, 24h or 7d | Default: `24h` |

**Example**

```bash
tokensave profile slow-queries --since 24h
```

### tokensave profile export

Print the sanitized export (static operation names and aggregates
only), e.g. to attach to a GitHub issue

```text
tokensave profile export [--since SINCE] [--output OUTPUT]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--since SINCE` | Window to include, e.g. 24h or 7d | Default: `7d` |
| `--output OUTPUT` (`-o`) | Write to this file instead of stdout | Optional |

**Example**

```bash
tokensave profile export --output profile.json
```

### tokensave profile reset

Delete all recorded profile data (asks first unless `--force`)

```text
tokensave profile reset [--force]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--force` | Delete without asking; required when stdin is not a terminal | Off unless supplied |

**Example**

```bash
tokensave profile reset --help
```

Review the selected scope before running this operation. Removal can affect persisted state or integrations; do not use it as a routine sync operation.

### tokensave quality-diff

Compare code quality at two indexed branch tips without changing files.

```text
tokensave quality-diff --base BASE [--target TARGET] [--json] [--fail-on FAIL_ON] [--cyclomatic CYCLOMATIC] [--cognitive COGNITIVE] [--function-lines FUNCTION_LINES] [--fan-out FAN_OUT] [--min-increase MIN_INCREASE] [--allow-stale]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--base BASE` | Base indexed branch or revision to compare. | Required |
| `--target TARGET` | Target indexed branch or revision to compare. | Default: `HEAD` |
| `--json` | Output as JSON. | Off unless supplied |
| `--fail-on FAIL_ON` | Return a failing exit status on regression; accepted value: `regression`. | Optional |
| `--cyclomatic CYCLOMATIC` | Cyclomatic complexity threshold. | Default: `10` |
| `--cognitive COGNITIVE` | Cognitive complexity threshold. | Default: `15` |
| `--function-lines FUNCTION_LINES` | Function length threshold, in lines. | Default: `100` |
| `--fan-out FAN_OUT` | Fan-out threshold. | Default: `10` |
| `--min-increase MIN_INCREASE` | Minimum increase to report. | Default: `3` |
| `--allow-stale` | Allow comparison of stale indexes. | Off unless supplied |

**Example**

```bash
tokensave quality-diff --base main --target HEAD --json
```

### tokensave branch

Manage multi-branch indexing

```text
tokensave branch <subcommand>
```

Subcommands: [`list`](#tokensave-branch-list), [`add`](#tokensave-branch-add), [`remove`](#tokensave-branch-remove), [`set-default`](#tokensave-branch-set-default), [`removeall`](#tokensave-branch-removeall), [`gc`](#tokensave-branch-gc).

**Example**

```bash
tokensave branch --help
```

### tokensave branch list

List tracked branches and their DB sizes

```text
tokensave branch list [--path PATH]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--path PATH` (`-p`) | Project path (default: current directory) | Optional |

**Example**

```bash
tokensave branch list
```

### tokensave branch add

Track a new branch (copies nearest ancestor DB + incremental sync)

```text
tokensave branch add [NAME] [--path PATH] [--if-enabled]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `NAME` | Branch name to track (default: current branch) | Optional |
| `--path PATH` (`-p`) | Project path (default: current directory) | Optional |
| `--if-enabled` | Only track when auto-tracking is enabled, otherwise exit successfully without doing anything (#397). For automated callers — the `post-checkout` hook passes this — so the `auto_track` config field (or `TOKENSAVE_AUTO_TRACK`) governs auto-tracking on every entry point rather than only inside `TokenSave::open`. A human typing `branch add` has asked for it, so the flag is opt-in rather than the default. | Off unless supplied |

**Example**

```bash
tokensave branch add
```

### tokensave branch remove

Remove a tracked branch and delete its DB

```text
tokensave branch remove <NAME> [--path PATH]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `NAME` | Branch name to remove | Required |
| `--path PATH` (`-p`) | Project path (default: current directory) | Optional |

**Example**

```bash
tokensave branch remove --help
```

Review the selected scope before running this operation. Removal can affect persisted state or integrations; do not use it as a routine sync operation.

### tokensave branch set-default

Make a branch the default, keeping the data already indexed

An untracked branch takes over the current default's entry and
database. A tracked branch becomes the default with its own
database; the previous default stays as an ordinary branch entry.

```text
tokensave branch set-default <NAME> [--path PATH]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `NAME` | Branch to make the default | Required |
| `--path PATH` (`-p`) | Project path (default: current directory) | Optional |

**Example**

```bash
tokensave branch set-default --help
```

### tokensave branch removeall

Remove all tracked branches (keeps only the default branch)

```text
tokensave branch removeall [--path PATH]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--path PATH` (`-p`) | Project path (default: current directory) | Optional |

**Example**

```bash
tokensave branch removeall --help
```

Review the selected scope before running this operation. Removal can affect persisted state or integrations; do not use it as a routine sync operation.

### tokensave branch gc

Remove DBs for branches that no longer exist in git

```text
tokensave branch gc [--path PATH]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--path PATH` (`-p`) | Project path (default: current directory) | Optional |

**Example**

```bash
tokensave branch gc --help
```

Review the selected scope before running this operation. Removal can affect persisted state or integrations; do not use it as a routine sync operation.

### tokensave wipe

Wipe local tokensave DBs (current folder, parents, and children)

```text
tokensave wipe [--all]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--all` (`-a`) | Wipe ALL tracked projects so the global DB ends empty | Off unless supplied |

**Example**

```bash
tokensave wipe --help
```

Review the selected scope before running this operation. Removal can affect persisted state or integrations; do not use it as a routine sync operation.

### tokensave list

List tokensave projects (current folder, parents, and children)

```text
tokensave list [--all]
```

| Argument or option | Meaning | Default / constraints |
| --- | --- | --- |
| `--all` (`-a`) | List ALL tracked projects from the global DB | Off unless supplied |

**Example**

```bash
tokensave list --all
```

