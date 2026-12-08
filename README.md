# OpenSwissManager

[![CI](https://github.com/hieudoanm/open.swiss.manager/actions/workflows/ci.yaml/badge.svg?branch=master)](https://github.com/hieudoanm/open.swiss.manager/actions/workflows/ci.yaml?branch=master) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Topics: `chess`, `tournament`, `swiss-system`, `pairing`, `rust`, `tauri`, `cli`

OpenSwissManager — a Swiss-system tournament manager (like
[swiss-manager.at](https://swiss-manager.at/)): pairings, results, standings
with Buchholz/Sonneborn-Berger tiebreaks, and a Tauri desktop app.

**Live site:** <https://hieudoanm.github.io/open.swiss.manager/>

## Structure

```text
open.swiss.manager/
  Cargo.toml          # Workspace root
  crates/
    swiss-core/       # pairing engine, tiebreaks, SQLite store
    swiss-cli/        # `swiss-manager` binary
  packages/
    data/             # CSV seed data (source of truth) + uv/SQLite port
    desktop/          # Tauri 2 + Next.js 16 app (SQLite via tauri-plugin-sql)
    landing/          # Next.js static-export site → GitHub Pages
```

## CLI quick start

```sh
swiss-manager new MyOpen --rounds 7          # create a Swiss tournament
swiss-manager add 1 "Hikaru" --title GM --rating 2800
swiss-manager pair 1                          # pair the next round
swiss-manager result 1 1 "Hikaru" "Giri" 1    # record a score (1 / 0.5 / 0)
swiss-manager standings 1                     # points + tiebreaks
swiss-manager export 1                        # JSON dump
```

Data is stored in a SQLite file (`--db`, default `swiss-manager.db`).
Formats: `swiss` (default) and `round-robin`.

## Install

```sh
./scripts/install.sh            # prebuilt CLI from the latest release
./scripts/install-local.sh      # build + install from this checkout
```

## Development

```bash
cargo build && cargo test       # Rust workspace
cargo run -p swiss-cli -- --help
pnpm install && pnpm --filter swiss-manager-landing build
```
