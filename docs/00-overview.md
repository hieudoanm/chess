# 00 — Overview

Product vision and scope for `chess`.

- **What it is:** a Rust chess engine workspace — rules/movegen core,
  search engine, UCI CLI, match arena, game-data tooling, NNUE trainer —
  plus a Tauri desktop tournament manager and a landing/docs site.
- **Why it exists:** a correct, hackable engine codebase with tooling for
  strength testing (arena), data (PGN/SQLite) and evaluation (NNUE).
- **Surfaces:** `chess` CLI (UCI + MCP), `arena`, `games` binaries,
  `nnue-train`, `chess-desktop` (Tauri), `chess-landing` (Next.js static).
- **Scope boundary:** engine correctness first — perft must match published
  values; exotic variants and GUI play are out of scope for the core crates.
