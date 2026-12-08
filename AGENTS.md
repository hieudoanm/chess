# AGENTS.md — open.swiss.manager

OpenSwissManager — a Swiss-system chess tournament manager (like
swiss-manager.at) in a Rust Cargo workspace plus a Tauri desktop app and a
Next.js landing site.

## Structure

- `crates/swiss-core` (`swiss-core`) — pairing engine: Dutch-style Swiss pairing
  (adjacent score-group, rematch avoidance, color balancing), round-robin
  circle method, tiebreaks (Buchholz, Sonneborn-Berger, average, progress),
  SQLite persistence via `rusqlite`
- `crates/swiss-cli` (`swiss-cli`) — `swiss-manager` binary: tournament/player/
  pair/result/standings/export commands
- `packages/data` — CSV seed data (source of truth for sample tournaments,
  players, matches, groups, federations) plus a Python/uv project that ports
  it into a normalized relational SQLite database; see its `README.md`
- `packages/desktop` (`swiss-manager-desktop`) — Tauri 2 + Next.js 16 static
  export; SQLite via `tauri-plugin-sql` (IndexedDB fallback in browser dev);
  `src-tauri/` Rust shell builds separately (own AGENTS.md)
- `packages/landing` (`swiss-manager-landing`) — Next.js 16 static-export site
  → GitHub Pages at `https://hieudoanm.github.io/open.swiss.manager/`
  (`basePath: "/open.swiss.manager"`)
- `scripts/` — `install.sh` (prebuilt release) / `install-local.sh` (local build)

## Commands

```bash
cargo build && cargo test                 # Rust workspace
cargo run -p swiss-cli -- --help          # CLI
cargo fmt --all -- --check && cargo clippy --workspace --all-targets -- -D warnings
cd packages/desktop && pnpm typecheck && pnpm build && pnpm tauri:build
cd packages/landing && pnpm lint && pnpm typecheck && pnpm build
```

## Conventions

- Rust 2021 edition; workspace members live in `crates/`.
- `packages/desktop/src-tauri` is excluded from the workspace and builds
  separately.
- CLI data lives in a SQLite file (`--db`, default `swiss-manager.db`).
- Desktop talks to SQLite through `tauri-plugin-sql` from `src/lib/db.ts`;
  the exported `db` API is the only persistence surface — keep it stable.
- Landing: `output: "export"` must stay; `basePath`/`assetPrefix` are
  `/open.swiss.manager` in production.
- Release assets: `cli-swiss-manager-<target-triple>[.exe]` and
  `desktop-swiss-manager-<target-triple>.<ext>`.

## Validation

- `cargo fmt`/`clippy -D warnings`/`test` clean; `pnpm typecheck`/`lint`/`build`
  per package.

## Known limits

- `swiss-core` pairing is a Dutch-system approximation — no floaters or
  full FIDE color-entropy minimization (`shortcut:` in `pairing.rs`).
