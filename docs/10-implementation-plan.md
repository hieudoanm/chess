# 10 — Implementation Plan

Delivered phases:

1. **Core** — board, pieces, legal movegen, FEN, perft.
2. **Engine** — negamax + alpha-beta + material eval, depth control.
3. **CLI** — board/moves/play/uci/bench commands.
4. **Surfaces** — UCI protocol, MCP server, arena crate.
5. **Data** — games PGN/SQLite tooling, NNUE trainer.
6. **Apps** — Tauri desktop tournament manager, Next.js landing site.

Future candidates: NNUE integration into search eval, opening book,
stronger eval (tapered eval), more desktop tournament features.
