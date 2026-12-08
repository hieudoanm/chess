# OpenSwissManager

[![CI](https://github.com/hieudoanm/open.swiss.manager/actions/workflows/ci.yaml/badge.svg?branch=master)](https://github.com/hieudoanm/open.swiss.manager/actions/workflows/ci.yaml?branch=master) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Topics: `chess`, `tournament`, `swiss-system`, `pairing`, `rust`, `tauri`, `cli`

> A Swiss-system chess tournament manager in Rust — Dutch-style pairings, round-robin support, Buchholz / Sonneborn-Berger / average tiebreaks, SQLite persistence, a `swiss-manager` CLI, and a Tauri 2 desktop app.

OpenSwissManager is an open-source alternative to [swiss-manager.at](https://swiss-manager.at/) for running chess tournaments from the terminal or a cross-platform desktop application.

**Live site:** <https://hieudoanm.github.io/open.swiss.manager/>

## Table of Contents

- [Features](#features)
- [Repository layout](#repository-layout)
- [Installation](#installation)
- [CLI quick start](#cli-quick-start)
- [CLI reference](#cli-reference)
- [Packages](#packages)
- [Development](#development)
- [Contributing](#contributing)
- [License](#license)

## Features

- **Swiss-system & round-robin formats** — Dutch-style Swiss pairings with color balancing and repeat-pairing avoidance, plus full round-robin support.
- **Tiebreaks** — Built-in calculation for Buchholz, Sonneborn-Berger (SB), average Buchholz, and progress.
- **SQLite storage** — All tournaments, players, rounds, and games are persisted in a single SQLite database (`swiss-manager.db` by default, configurable via `--db`).
- **CLI (`swiss-manager`)** — Fast static Rust binary for creating tournaments, registering players, generating pairings, recording results, viewing standings, and exporting JSON.
- **Desktop app** — Cross-platform Tauri 2 + Next.js 16 application backed by SQLite via `tauri-plugin-sql`.
- **Seed data & landing site** — CSV seed data with a Python (`uv`) SQLite port, plus a Next.js static-export landing page deployed to GitHub Pages.

## Repository layout

| Path                | Component                                                      | Stack                                   |
| ------------------- | -------------------------------------------------------------- | --------------------------------------- |
| `crates/swiss-core` | Pairing engine, tiebreaks, schedule resolution, SQLite store   | Rust                                    |
| `crates/swiss-cli`  | `swiss-manager` CLI binary                                     | Rust, Clap                              |
| `packages/data`     | CSV seed data (source of truth), DBML schema, `uv`/SQLite port | Python, `uv`, SQLite                    |
| `packages/desktop`  | Cross-platform desktop application                             | Tauri 2, Next.js 16, `tauri-plugin-sql` |
| `packages/landing`  | Static-export landing site → GitHub Pages                      | Next.js, TypeScript                     |
| `assets/`           | Branding, piece SVGs, demo assets, and sync scripts            | SVG, PNG, Shell                         |
| `scripts/`          | CLI installers (`install.sh`, `install-local.sh`)              | Shell                                   |

## Installation

### CLI (prebuilt release)

```sh
./scripts/install.sh
```

Prebuilt CLI binaries are published per target on GitHub Releases:

| Platform            | Asset                                           |
| ------------------- | ----------------------------------------------- |
| Linux x86_64        | `cli-swiss-manager-x86_64-unknown-linux-gnu`    |
| Linux ARM64         | `cli-swiss-manager-aarch64-unknown-linux-gnu`   |
| macOS Apple Silicon | `cli-swiss-manager-aarch64-apple-darwin`        |
| macOS Intel         | `cli-swiss-manager-x86_64-apple-darwin`         |
| Windows x86_64      | `cli-swiss-manager-x86_64-pc-windows-msvc.exe`  |
| Windows ARM64       | `cli-swiss-manager-aarch64-pc-windows-msvc.exe` |

Desktop bundles (Tauri) are published per target as `desktop-swiss-manager-<target-triple>.{dmg,app.zip,deb,rpm,AppImage,msi,-setup.exe}`.

### CLI (build from source)

```sh
./scripts/install-local.sh
# or
cargo install --path crates/swiss-cli
```

## CLI quick start

```sh
swiss-manager new MyOpen --rounds 7          # create a Swiss tournament
swiss-manager add 1 "Hikaru" --title GM --rating 2800
swiss-manager add 1 "Giri" --title GM --rating 2750
swiss-manager pair 1                          # pair the next round
swiss-manager result 1 1 "Hikaru" "Giri" 1    # record a score (1 / 0.5 / 0)
swiss-manager standings 1                     # points + tiebreaks
swiss-manager export 1                        # JSON dump
```

Data is stored in a SQLite file (`--db`, default `swiss-manager.db` in the current working directory). Supported tournament formats are `swiss` (default) and `round-robin`.

## CLI reference

```text
Usage: swiss-manager [OPTIONS] <COMMAND>

Options:
      --db <DB>  SQLite database path [default: swiss-manager.db]
  -h, --help     Print help
  -V, --version  Print version
```

| Command     | Description                                                                                |
| ----------- | ------------------------------------------------------------------------------------------ |
| `new`       | Create a tournament                                                                        |
| `list`      | List tournaments                                                                           |
| `show`      | Show tournament info                                                                       |
| `add`       | Add a player: `name [--title GM] [--rating 2500] [--fide-id 12345] [--seed 1] [--group A]` |
| `pair`      | Generate pairings for the next round and print them                                        |
| `games`     | Show pairings of a round                                                                   |
| `result`    | Record a result: `swiss-manager result T R "White Name" "Black Name" 1\|0.5\|0`            |
| `standings` | Standings with Buchholz / Sonneborn-Berger / average tiebreaks                             |
| `schedule`  | Show the planned schedule (slots may be unresolved)                                        |
| `export`    | Export tournament as JSON                                                                  |
| `help`      | Print help for `swiss-manager` or a subcommand                                             |

## Packages

- **`packages/desktop`** — Tauri 2 + Next.js 16 desktop app using `tauri-plugin-sql` for local SQLite persistence, with Jest unit tests and Playwright E2E tests.
- **`packages/landing`** — Next.js static-export site deployed to GitHub Pages.
- **`packages/data`** — Canonical CSV seed data, DBML schema (`schema.dbml`), and a Python/`uv` SQLite port.

## Development

### Prerequisites

- Rust toolchain (`cargo`, `rustfmt`, `clippy`)
- Node.js (`26.14.0`, see `.nvmrc` / `.node-version`) and `pnpm` (`12.26.0`)

### Rust workspace

```bash
cargo build                     # build crates/swiss-core and crates/swiss-cli
cargo test                      # run Rust tests
cargo run -p swiss-cli -- --help
```

The `Makefile` also provides shortcuts: `make build`, `make test`, `make fmt`, `make clippy`, `make check`, `make release`, and `make ci`.

### JavaScript / TypeScript workspace

```bash
pnpm install
pnpm build                      # turbo run build
pnpm dev                        # turbo run dev
pnpm --filter swiss-manager-landing build
```

### Pre-PR checks

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
pnpm typecheck && pnpm lint
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup instructions and pull request checks.

## License

[MIT](LICENSE)
