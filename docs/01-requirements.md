# 01 — Requirements

## Functional requirements

- **FR-1** Legal move generation with full rules: check/checkmate/
  stalemate, castling, en passant, promotion, FEN/PGN support.
- **FR-2** Search: negamax with alpha-beta pruning, material eval,
  configurable depth.
- **FR-3** UCI protocol: `uci`, `isready`, `ucinewgame`, `position`,
  `go [depth N]`, `stop`, `quit` → `bestmove`.
- **FR-4** CLI commands: `board`, `moves`, `play`, `uci`, `mcp`, `bench`.
- **FR-5** MCP server over stdio JSON-RPC (and `--http`) exposing board,
  moves, best-move tools.
- **FR-6** Arena: pit `chess` vs any UCI engine, N games at fixed depth,
  W/L/D reporting.
- **FR-7** Games tooling: download PGN archives, parse PGN, fetch titled
  players (Chess.com public API, Lichess DB explorer), local SQLite store.
- **FR-8** NNUE trainer producing `nnue_weights.bin`.
- **FR-9** Desktop tournament manager (Tauri + Next.js + sql.js).
- **FR-10** Landing/docs static site on GitHub Pages.

## Non-functional requirements

- **NFR-1** Perft depths 1–3 must equal published values (20, 400, 8902).
- **NFR-2** `cargo test` green; clippy/fmt clean.
- **NFR-3** Engine stays dependency-light; NNUE weights optional at runtime.
- **NFR-4** Public APIs only for external data (Chess.com/Lichess) — no
  scraping of authenticated endpoints.
