# AGENTS.md — crates/cli (`chess-cli`)

The `chess` binary: board display, move listing, interactive play, UCI mode,
MCP server (`mcp`/`mcp_http`), and `bench` (perft benchmark). Thin clap layer
over `chess-core`/`chess-engine`.

## Commands

```bash
cargo run -p chess-cli -- <subcommand>
cargo run -p chess-cli -- bench        # perft depths 1-5
cargo run -p chess-cli -- uci          # UCI loop on stdin/stdout
```

## Conventions

- The engine speaks UCI: `uci`, `isready`, `ucinewgame`, `position`,
  `go [depth N]`, `stop`, `quit` → `bestmove`. Do not change the protocol.
- `chess bench` perft depths 1–3 must match published values (20, 400, 8902).
- Diagnostics/progress go to stderr; stdout carries machine-readable output.

## Validation

`cargo test -p chess-cli`; `cargo run -p chess-cli -- bench` for engine changes.
