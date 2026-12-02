# AGENTS.md — chess

Chess engine and tooling in a Rust Cargo workspace: a chess engine CLI with
UCI + MCP support, a UCI match arena, PGN/database tooling for Chess.com and
Lichess data, an NNUE weight trainer, plus a Tauri tournament-manager desktop
app and a Next.js landing site.

## Structure

- `crates/core` (`chess-core`) — Board, pieces, move generation, rules, FEN
- `crates/engine` (`chess-engine`) — Negamax search with alpha-beta pruning
- `crates/cli` (`chess-cli`) — `chess` binary: board/moves/play/uci/mcp/bench
- `crates/arena` (`arena`) — UCI match arena vs other engines (e.g. Stockfish)
- `crates/games` (`games`) — Chess.com/Lichess PGN + SQLite tooling; bins
  `games`, `download-pgn`, `parse-pgn`, `fetch-titled`, `fetch-titled-details`
- `crates/nnue-train` (`nnue-train`) — NNUE trainer → `nnue_weights.bin`
  (repo root)
- `packages/desktop` (`chess-desktop`) — Tauri 2 tournament manager: Next.js 16
  static export + sql.js, `src-tauri/` Rust shell (own AGENTS.md)
- `packages/landing` (`chess-landing`) — Next.js 16 static-export site + docs
  → GitHub Pages (own AGENTS.md)
- Key files: `crates/core/src/{position,move_gen,perft,rules}.rs`,
  `crates/engine/src/lib.rs`, `crates/cli/src/main.rs`,
  `crates/nnue-train/src/nnue.rs`

## Commands

```bash
cargo build              # all crates
cargo build --release
cargo test               # all tests
cargo run -p chess-cli -- <subcommand>
cargo bench / chess bench # perft benchmark (depths 1-5; 1-3 match published)
```

JS side (pnpm workspace, not part of the Cargo workspace — `packages/*` each
have their own AGENTS.md): `pnpm install`, `pnpm --filter chess-desktop dev`,
`pnpm --filter chess-landing build`.

## Conventions

- Rust 2021 edition; workspace members live in `crates/`.
- `packages/desktop/src-tauri` is excluded from the workspace and builds
  separately.
- The engine speaks UCI: `uci`, `isready`, `ucinewgame`, `position`,
  `go [depth N]`, `stop`, `quit` → `bestmove`.
- `chess bench` perft depths 1-3 must match published values (20, 400, 8902).

## Validation

- `cargo test` plus `cargo run -p chess-cli -- bench` for engine changes.
- Update landing demo output when CLI output format changes.
