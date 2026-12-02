# 04 — Architecture

See [`architecture.md`](architecture.md) for detailed notes.

```
chess/
├── crates/
│   ├── core/        chess-core — Board, Position, movegen, rules, FEN
│   ├── engine/      chess-engine — negamax + alpha-beta + eval
│   ├── cli/         chess-cli — `chess` binary (board/moves/play/uci/mcp/bench)
│   ├── arena/       UCI match arena vs external engines
│   ├── games/       PGN/DB tooling + bins (games, download-pgn, parse-pgn, fetch-titled*)
│   └── nnue-train/  NNUE trainer → nnue_weights.bin
└── packages/
    ├── desktop/     chess-desktop — Tauri 2 (Next.js static + sql.js + src-tauri)
    └── landing/     chess-landing — Next.js static site → GitHub Pages
```

- **Dependency direction:** `cli` → `engine` → `core`; `arena`/`games`/
  `nnue-train` are independent consumers; `packages/desktop` is outside
  the Cargo workspace (`src-tauri` excluded).
- **Engine boundary:** `chess-engine` never touches I/O; UCI lives in
  `chess-cli`; MCP wraps the same core calls.
