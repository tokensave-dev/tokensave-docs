---
title: How TokenSave works
description: Architecture diagrams of TokenSave — components, layers, the MCP server, indexing pipeline, incremental sync, data model, tool-call flow, index freshness and branch indexes.
---

This page explains TokenSave's behavior with diagrams: which processes run, how source code becomes a graph, how the graph stays fresh, and what happens when an agent calls a tool. Each diagram is followed by the details that matter when you use or troubleshoot TokenSave. The guides linked from each section cover configuration and edge cases.

## Components at a glance

TokenSave is a single binary, `tokensave`. The same binary is the command-line tool, the MCP server your agent talks to (`tokensave serve`), and the git hook target that keeps the index current. Everything runs on your machine.

```mermaid
flowchart TB
    accTitle: TokenSave components
    accDescr: A coding agent talks to tokensave serve over MCP on stdio. You run the tokensave CLI in a terminal. Git hooks run tokensave sync after commits, merges and checkouts. Both the MCP server and the CLI use the TokenSave engine, which parses the project's source files and reads and writes the project's code graph database in the state directory. Machine-wide settings and token totals live in the home directory.

    agent["Coding agent<br/>Claude Code · Codex · …"]
    you["You<br/>in a terminal"]
    git["Git hooks<br/>commit · merge · checkout"]

    subgraph bin["tokensave binary"]
        serve["tokensave serve<br/>MCP server"]
        cli["tokensave CLI<br/>init · sync · status …"]
        engine["TokenSave engine"]
        serve --> engine
        cli --> engine
    end

    agent <-->|"MCP over stdio"| serve
    you --> cli
    git -->|"tokensave sync"| cli

    src[("Source files")]
    state[("Project state<br/>code graph DB")]
    home[("~/.tokensave/<br/>config · totals")]

    engine -->|"parse"| src
    engine <-->|"read / write"| state
    bin -.-> home
```

- **No daemon.** Nothing runs in the background unless an agent has started `tokensave serve`. Between agent sessions, the [git hooks](/guides/indexing/#automatic-initialization) keep the index current.
- **One index per project.** The graph lives in the project's state directory: `.tokensave/` at the project root by default, or a [relocated state directory](/guides/indexing/#keeping-state-outside-the-repository).
- **Machine-wide files** in `~/.tokensave/`: `config.toml` holds your settings, and `global.db` totals the tokens saved across projects.
- **Privacy.** Source code never leaves your machine. See [Privacy](/guides/privacy/) for the few optional network calls.

## Inside the binary

The binary has three layers. Each depends only on the layers below it:

- The **command line** layer holds what is specific to running `tokensave` by hand: the commands, agent setup, upgrades, token accounting and the `ServeHost` glue (`auto_init` and optional host services) for `tokensave serve`.
- The **MCP layer** speaks the Model Context Protocol to agents and holds the stdio `serve` startup (`serve::run`), the tool definitions and handlers, the agent hook decisions and the cross-project registry in `~/.tokensave/global.db`.
- The **engine** does the code intelligence. It depends on nothing above it. Both layers above call it through the `TokenSave` facade: the MCP server for tool calls, and CLI commands such as `tokensave sync` directly.

From TokenSave 8.0 these layers are separate crates: `tokensave`, `tokensave-mcp` and [`tokensave-core`](/architecture/core/), allowing [native agent plugins](/integrations/plugins/) and [`tokensave-benchmarks`](https://github.com/tokensave-dev/tokensave-benchmarks) to link `tokensave-mcp` and `tokensave-core` directly without the CLI layer. In 7.x they are compiled into one crate; the runtime behavior described on this page is the same in both.

```mermaid
flowchart TB
    accTitle: Layers inside the tokensave binary
    accDescr: The command line layer, the tokensave crate, contains the CLI commands, agent setup, upgrades and the ServeHost adapter. It uses the MCP layer, the tokensave-mcp crate from 8.0, which contains the stdio serve startup, the MCP server with its tool definitions and handlers, the agent hook decisions, and the project registry and savings ledger in global.db. Native plugins and benchmarks also link tokensave-mcp directly. The MCP layer uses the engine through the TokenSave facade; CLI commands such as sync also call the facade directly. The engine, tokensave-core from 8.0, contains extraction, reference resolution, sync, storage, graph queries and context assembly, and configuration and state. Extraction uses tree-sitter grammars and storage uses the libSQL database.

    subgraph app["Command line · tokensave"]
        cmd["CLI commands"]
        agents["Agent setup<br/>install · doctor"]
        upd["Upgrades"]
        serveentry["ServeHost<br/>auto_init · host"]
        cmd ~~~ upd
        agents ~~~ serveentry
    end

    subgraph mcplayer["MCP layer · tokensave-mcp from 8.0"]
        direction LR
        mcp["MCP server<br/>serve · tools"]
        hooks["Agent hooks<br/>search guidance"]
        registry["Registry<br/>global.db"]
    end

    facade["TokenSave facade<br/>open · sync · query"]

    subgraph core["Engine · tokensave-core from 8.0"]
        extraction["Extraction<br/>50+ languages"]
        resolution["Resolution<br/>cross-file refs"]
        sync["Sync<br/>change detection"]
        storage["Storage<br/>schema · queries"]
        graphq["Graph · context<br/>traversal · ranking"]
        config["Config · state<br/>branches"]
        extraction ~~~ storage
        resolution ~~~ graphq
        sync ~~~ config
    end

    app --> mcplayer --> facade --> core
    core --> ts["tree-sitter<br/>grammars"]
    core --> libsql[("libSQL")]
```

## The MCP server

Agents use TokenSave through its MCP server, `tokensave serve`. [MCP](https://modelcontextprotocol.io/) (Model Context Protocol) is the standard way coding agents call external tools. You never start the server yourself: `tokensave install` [registers it](/integrations/agents/) in your agent's configuration, and the agent starts it as a child process when a session begins.

- **stdio, not a network port.** The agent and the server exchange JSON-RPC 2.0 messages over the server's standard input and output. Nothing listens on the network, and only the agent that started a server can talk to it. Diagnostics go to standard error, which many agents keep in their MCP logs.
- **One server per agent session.** Each session starts its own server. Several servers can have the same project open at once: they read the same index, and the sync lock lets only one of them write at a time. `tokensave servers` lists the servers running on the machine.
- **What the server offers.** It answers the MCP methods `initialize`, `tools/list`, `tools/call`, `resources/list`, `resources/read` and `ping`. The tools are the [MCP tools](/reference/mcp/). The resources are read-only summaries: `tokensave://status`, `tokensave://files`, `tokensave://overview`, `tokensave://branches` and `tokensave://schema`.

### Lifecycle of a server

```mermaid
sequenceDiagram
    accTitle: Lifecycle of the MCP server
    accDescr: The agent starts tokensave serve as a child process. The server picks its default project, opens the index and records itself in the server registry, then starts a catch-up sync in the background. The agent sends initialize and the server answers with its capabilities and instructions. The agent asks for the tool list and gets the core tools plus tokensave_more. Then the agent calls tools, as many times as it needs. The server exits when the agent closes its standard input, when the agent process is gone, when it receives a termination signal, or after an idle timeout if one is set.

    autonumber
    participant A as Agent
    participant S as tokensave serve
    participant E as Engine

    A->>S: start process (stdio)
    S->>S: pick default project
    S->>E: open index
    S-)E: catch-up sync, in background
    A->>S: initialize
    S-->>A: capabilities · instructions
    A->>S: tools/list
    S-->>A: core tools + tokensave_more
    loop each tool call
        A->>S: tools/call
        S->>E: query
        E-->>S: result
        S-->>A: result
    end
    A->>S: close stdin
    S->>S: exit
```

1. **Start.** The agent launches `tokensave serve`, usually with the project folder as its working directory. Setting `TOKENSAVE_DISABLE_SERVER=true` in the server's environment makes it exit at once, to [turn TokenSave off for a project](/guides/troubleshooting/#disabling-tokensave-for-specific-projects).
2. **Pick a project.** The server chooses the project it answers for by default (next section), opens its index and records itself in the server registry.
3. **Catch up.** A background sync picks up changes made while no agent was attached. The first answers do not wait for it. With the [filesystem watcher](/guides/indexing/#opt-in-filesystem-watcher) turned on, the watcher starts after this sync.
4. **Handshake.** `initialize` returns the server's capabilities and short instructions for the agent. `tools/list` returns the core tools plus `tokensave_more`, which lists the other tool areas (`analysis`, `edit`, `git`, `memory`, `navigate`) on demand, to keep the tool schemas the agent pays for small. `"tools": "full"` in `.tokensave/config.json` lists every tool, and `disabled_tool_areas` in `~/.tokensave/config.toml` hides areas. See [Listing fewer tools](/reference/mcp/#listing-fewer-tools).
5. **Serve.** Each `tools/call` runs as shown in [How an agent's tool call is answered](#how-an-agents-tool-call-is-answered).
6. **Exit.** The server stops when the agent closes its standard input, when it receives a termination signal, or, on Linux and macOS, within 30 seconds of the agent process exiting. `--idle-timeout-secs N` also stops it after `N` seconds without a request; that is off by default, and meant for agents that leave servers running.

### Which project a server answers for

```mermaid
flowchart TB
    accTitle: How the MCP server picks its default project
    accDescr: If serve was started with --path, the server uses the project at that path, or has no default project if that folder has no index. Otherwise it looks for an index that owns the working directory, respecting repository and worktree boundaries. It initializes the checkout when auto_init allows it. If it cannot open that project, it tries the equivalent path in the main checkout of a linked worktree, then a project registered in global.db, then the roots the agent sends in initialize. If none matches, the server runs with no default project, and each call must name a project with graph_root or come from an agent that reports its roots.

    start(["tokensave serve"])
    path["--path given?"]
    walk["Open local index<br/>or auto-init?"]
    wt["Index at main<br/>checkout path?"]
    reg["Registered project<br/>matches?"]
    roots["initialize roots<br/>match a project?"]
    explicit(["That project,<br/>or none"])
    found(["Default project"])
    none(["No default project<br/>calls use graph_root"])

    start --> path
    path -->|yes| explicit
    path -->|no| walk
    walk -->|no| wt
    wt -->|no| reg
    reg -->|no| roots
    roots -->|no| none
    walk -->|yes| found
    wt -->|yes| found
    reg -->|yes| found
    roots -->|yes| found
```

- **Usually the working directory decides.** Agents usually start the server inside the checkout they want to query. TokenSave discovers its index using the [repository and worktree boundaries](/guides/indexing/#linked-worktree-indexes). From a subfolder, the server still finds the project root and limits listings to that subfolder by default.
- **Fallbacks** cover agents that start servers from another folder, such as an editor launched from your home directory: the main checkout of a linked worktree, a project registered in `~/.tokensave/global.db` (the only one, or the one that contains or sits under the working directory), and the `roots` some agents send in `initialize`.
- **No default project is not an error.** The server keeps running. A call can still name any indexed project with `graph_root`, and an agent that supports MCP roots is answered from the project that contains them. See [Which project a call answers](/reference/mcp/#which-project-a-call-answers).

## From source code to a graph

`tokensave init` builds the full index. It walks the project, parses every supported file, and stores what it finds as **nodes** (symbols) and **edges** (relationships).

```mermaid
flowchart TB
    accTitle: Indexing pipeline
    accDescr: Discovery walks the project and keeps supported files that are not excluded. Each file goes to an extraction worker process, which parses it with tree-sitter and walks the syntax tree. That produces nodes, edges within the file, and unresolved references. The resolver matches unresolved references against all known symbols and turns matches into cross-file edges. Everything is written to the code graph database.

    walk["1 · Discover<br/>.gitignore · excludes<br/>supported languages"]
    subgraph workers["2 · Extract · worker processes"]
        parse["tree-sitter<br/>parse"] --> ast["walk the<br/>syntax tree"]
    end
    out["nodes · in-file edges<br/>unresolved refs"]
    resolve["3 · Resolve<br/>names → symbols"]
    db[("4 · Store<br/>code graph DB")]

    walk --> workers --> out
    out --> resolve -->|"cross-file edges"| db
    out --> db
```

1. **Discover.** Walk the project, skipping files that `.gitignore` or your [`exclude` settings](/guides/configuration/#project-exclusions) remove and files in languages TokenSave does not support. See [Supported languages](/guides/languages/).
2. **Extract.** Parse each file with its tree-sitter grammar and walk the syntax tree. Each symbol becomes a node; relationships inside the file become edges. A call or type reference whose target may live in another file is kept as an **unresolved reference**. Extraction runs in `tokensave extract-worker` subprocesses, so a grammar that crashes on an unusual file cannot take down the CLI or the MCP server.
3. **Resolve.** Match every unresolved reference against the names of all known symbols. A match becomes a typed edge (`calls`, `uses`, `implements`, …) that connects two files.
4. **Store.** Write nodes, edges and file records to the database in batches.

## What the graph stores

The database is a libSQL (SQLite-compatible) file in the state directory. These are its main tables:

```mermaid
erDiagram
    accTitle: Main tables of the code graph
    accDescr: Each file record has many nodes. Each node can be the source or the target of many edges. A node can have many unresolved references, which wait for the resolver to find their target. The metadata table stores key-value pairs such as sync timestamps.

    FILES ||--o{ NODES : defines
    NODES ||--o{ EDGES : "source / target"
    NODES ||--o{ UNRESOLVED_REFS : "waits to resolve"

    FILES {
        text path PK
        text content_hash
        int size
        int modified_at
    }
    NODES {
        text id PK
        text kind
        text name
        text file_path FK
        int start_line
        text signature
    }
    EDGES {
        text source FK
        text target FK
        text kind
        int line
    }
    UNRESOLVED_REFS {
        text from_node_id FK
        text reference_name
        int line
    }
    METADATA {
        text key PK
        text value
    }
```

- **Nodes** are symbols: functions, methods, classes, structs, traits, fields, modules and so on. A node's ID is a hash of its file, kind, name and line, so two symbols with the same name in one file still get different IDs.
- **Edges** are typed relationships: `contains`, `calls`, `uses`, `implements`, `extends`, `annotates`, `type_of`, `returns` and others. Tools such as `tokensave_callers`, `tokensave_callees` and `tokensave_impact` are walks over these edges.
- **Files** record each indexed file's content hash, size and modification time. Sync uses them to find what changed.
- **Full-text indexes** over symbol names and bodies serve `tokensave_search` and `tokensave_context`.

## Incremental sync

After the first index, `tokensave sync` re-indexes only what changed. Every way of refreshing the index (the CLI, the git hooks and the MCP server) runs this same sequence.

```mermaid
sequenceDiagram
    accTitle: Incremental sync
    accDescr: The caller asks the engine to sync. The engine takes the project's sync lock; if another process holds it, the sync waits or stops. The engine scans the project and hashes every file, then compares the hashes with the files table to find new, modified and removed files. It deletes the rows of removed files, re-extracts new and modified files in workers, and replaces their nodes and edges. Then it resolves references across the whole graph, records the sync time, and releases the lock.

    autonumber
    participant C as Caller
    participant E as Engine
    participant L as Sync lock
    participant W as Workers
    participant D as Graph DB

    C->>E: sync
    E->>L: acquire
    alt lock held by another sync
        L-->>E: busy
        E-->>C: wait, or stop with a message
    else lock acquired
        E->>E: scan and hash files
        E->>D: compare with files table
        D-->>E: new · modified · removed
        E->>D: delete removed files
        E->>W: extract changed files
        W-->>E: nodes · edges · refs
        E->>D: replace their rows
        E->>D: resolve all references
        E->>L: release
        E-->>C: summary
    end
```

- **Content, not timestamps, decides.** A file is re-indexed only when its content hash changes, so `touch` or a save without edits does not cause work.
- **Resolution is global.** A new file can be the target of references that other files made earlier, and a deleted file can leave references dangling. So after re-extracting, the resolver runs over every unresolved reference in the project, not only the changed files.
- **One writer, many readers.** The sync lock lets only one process write to a project's index at a time. Readers do not take the lock: the MCP server keeps answering from a consistent snapshot while a sync runs.
- `tokensave sync -f` forces a full re-index. See [Indexing and freshness](/guides/indexing/) for slow syncs and skipped folders.

## How an agent's tool call is answered

When your agent calls a tool such as `tokensave_search`, the MCP server makes sure it answers from the right index, refreshes that index if files changed, runs the query, and adds any warning you need to see.

```mermaid
sequenceDiagram
    accTitle: Handling an MCP tool call
    accDescr: The agent sends a tools/call request over stdio. If the call names graph_root, the server opens that project's index read-only and answers from it without any local repair. Otherwise the server leases the index of the branch checked out in the working tree. If no freshness check ran in the last 30 seconds, it compares indexed files with the disk and syncs the stale ones. It then runs the tool against the engine, adds warnings such as a fallback index or files still pending, records the tokens saved, and returns the result.

    autonumber
    participant A as Agent
    participant S as MCP server
    participant B as Branches
    participant E as Engine

    A->>S: tools/call
    alt names graph_root
        S->>E: query that project, read-only
        E-->>S: result
        S-->>A: result + warnings
    else local project
        S->>B: lease checked-out branch
        B-->>S: its index
        opt no check in last 30 s
            S->>E: sync stale files
        end
        S->>E: run the tool
        E-->>S: result
        S->>S: warnings · tokens saved
        S-->>A: result
    end
```

- **Freshness is checked on demand.** Each call checks whether indexed files changed, at most once every 30 seconds, and syncs them before answering. A file that could not be refreshed in time is named in a short banner at the top of the response, so the agent reads only that file directly and trusts the rest.
- **The branch decides the index.** With [multi-branch indexing](/guides/multi-branch/), the server serves the index of the branch that is checked out, and switches when you change branch.
- **`graph_root` is read-only.** A query against another project never syncs or repairs it; you only get a warning if its index is old or borrowed from another branch.
- **Warnings come first.** Messages such as a fallback index or an available update appear at the start of the response, where agents see them.

## What keeps the index fresh

Several independent triggers refresh the index. They all end in the same incremental sync, and the sync lock makes sure they never write at the same time.

```mermaid
flowchart TB
    accTitle: Index freshness triggers
    accDescr: Four triggers lead to an incremental sync. When the MCP server starts, it runs a catch-up sync in the background. Before each tool call, the server checks for stale files at most every 30 seconds. Git hooks run a sync after a commit, a merge or a checkout. The optional filesystem watcher applies changes after a quiet period. All of them pass through the project's sync lock to the same incremental sync, which updates the code graph.

    onstart["Server start<br/>catch-up sync"]
    oncall["Each tool call<br/>30 s cooldown"]
    hooks["Git hooks<br/>commit · merge<br/>checkout"]
    watch["File watcher<br/>opt-in"]

    lock{{"Sync lock<br/>one writer"}}
    sync["Incremental sync"]
    db[("Code graph DB")]

    onstart --> lock
    oncall --> lock
    hooks --> lock
    watch -.-> lock
    lock --> sync --> db
```

- **On connect**, the MCP server catches up with changes made while no agent was attached, such as a `git pull`, without delaying the first answer.
- **On every tool call**, the staleness check covers edits made during the session.
- **Git hooks** cover work done without an agent. Hook-triggered syncs run one at a time per project: if one is already running, a new hook leaves a rerun request so the active sync makes one more pass when it finishes.
- **The filesystem watcher** is off by default. Turn it on with `filesystem_watch_enabled`; see [Opt-in filesystem watcher](/guides/indexing/#opt-in-filesystem-watcher).

## Branches and worktrees

By default a project has one index for all branches. With [multi-branch indexing](/guides/multi-branch/), each tracked branch gets its own database. A new branch starts as a copy of its nearest tracked ancestor, so only the files that differ are parsed.

```mermaid
flowchart TB
    accTitle: Branch indexes
    accDescr: branch-meta.json records the default branch and each tracked branch with its parent. The main branch has its own database. Tracking feature-a copies the main database and then syncs only the files that differ. A branch created from feature-a copies feature-a's database. An untracked branch is served read-only from its nearest tracked ancestor's database, with a warning.

    meta["branch-meta.json<br/>tracked branches · parents"]
    main[("main")]
    fa[("feature-a")]
    fb[("feature-b")]
    untracked["untracked<br/>branch"]

    meta -.- main
    main -->|"copy + sync diff"| fa
    fa -->|"copy + sync diff"| fb
    untracked -.->|"read-only fallback"| main
```

- **Tracking is near instant**: copying the ancestor's database is cheap, and the next sync parses only changed files.
- **Untracked branches borrow, never write.** An untracked branch is answered from the nearest tracked ancestor's index, read-only, with a warning that suggests `tokensave branch add`. [Automatic tracking](/guides/multi-branch/#automatic-branch-tracking-v730) (on by default) tracks new branches as you check them out.
- **Worktrees are separate checkouts.** Run `tokensave init` in each worktree to give every agent its own index. On 7.19.1, an uninitialized nested worktree can borrow its enclosing checkout’s index. Starting with 8.0.0-rc.5, that discovery behavior requires `share_with_worktrees`. See [Linked worktree indexes](/guides/indexing/#linked-worktree-indexes).

## Where to go next

- [Indexing and freshness](/guides/indexing/): project discovery, state directories and every freshness mechanism in detail.
- [Multi-branch indexing](/guides/multi-branch/): tracking, fallback and cleanup of branch indexes.
- [MCP tools](/reference/mcp/): what each tool returns.
- [Core engine & shared crates](/architecture/core/): `tokensave-core`, `tokensave-mcp`, native plugins and the benchmark suite.
