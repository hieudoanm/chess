# Contributing to OpenSwissManager

Thanks for contributing to OpenSwissManager, a Swiss-system chess tournament
manager — Rust CLI + core library, a Tauri desktop app, and a landing site.

## Repository layout

- `crates/swiss-core` (`swiss-core`) — pairing engine, tiebreaks, SQLite store.
- `crates/swiss-cli` (`swiss-cli`) — the `swiss-manager` binary.
- `packages/desktop` — Tauri 2 + Next.js app (SQLite via `tauri-plugin-sql`).
- `packages/landing` — Next.js static-export site → GitHub Pages.

## Setup

```bash
git clone https://github.com/hieudoanm/open.swiss.manager.git
cd open.swiss.manager
cargo build
pnpm install
```

## Checks

Run before opening a pull request:

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
pnpm typecheck && pnpm lint
```
