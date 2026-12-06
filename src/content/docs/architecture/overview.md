---
title: How TokenSave works
description: Architecture diagrams of TokenSave — components, indexing pipeline, incremental sync, data model, MCP request flow, index freshness and branch indexes.
---

# How TokenSave works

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

The binary has two layers. The **application layer** is everything specific to the command line and to agents. The **engine** does the code intelligence and depends on nothing in the application layer. From TokenSave 8.0, the engine is published separately as the [`tokensave-core`](/architecture/core/) crate; in 7.x it is compiled into the same crate.

```mermaid
flowchart TB
    accTitle: Layers inside the tokensave binary
    accDescr: The application layer contains the CLI commands, the MCP server, agent integrations, git hooks, token accounting and update checks. It calls the engine through the TokenSave facade. The engine contains extraction, reference resolution, sync, storage, graph queries and context assembly, and configuration and state. Extraction uses tree-sitter grammars and storage uses the libSQL database.

    subgraph app["Application layer · tokensave crate"]
        cmd["CLI commands"]
        mcp["MCP server<br/>tools · handlers"]
        agents["Agent setup<br/>install · doctor"]
        hooks["Git hooks"]
        acct["Token accounting"]
        upd["Update checks"]
        cmd ~~~ hooks
        mcp ~~~ acct
        agents ~~~ upd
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

    app --> facade --> core
    core --> ts["tree-sitter<br/>grammars"]
    core --> libsql[("libSQL")]
```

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
- **Git hooks** cover work done without an agent. Hook-triggered syncs are single-flight: if one is already running, later ones exit at once.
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
- **Worktrees are separate checkouts.** Each linked worktree can have its own index (`tokensave init` in the worktree). A worktree nested inside the main checkout borrows the main index until it has one, with a notice on each response. This lets several agents work in parallel, each in its own worktree.

## Where to go next

- [Indexing and freshness](/guides/indexing/): project discovery, state directories and every freshness mechanism in detail.
- [Multi-branch indexing](/guides/multi-branch/): tracking, fallback and cleanup of branch indexes.
- [MCP tools](/reference/mcp/): what each tool returns.
- [Core engine](/architecture/core/): the `tokensave-core` crate.
