# 04 — Architecture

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

---

## Crate dependency graph

```
chess-core  (board, pieces, movegen, rules, FEN — no I/O)
    ▲
chess-engine (negamax + alpha-beta + eval — pure search)
    ▲
chess-cli    (`chess` binary: board/moves/play/uci/mcp/bench)

arena       (UCI engine-vs-engine — spawns `chess uci` + opponent UCI)
games       (PGN parse, Chess.com/Lichess fetch, SQLite store — independent)
nnue-train  (offline trainer → nnue_weights.bin — independent)
```

`packages/desktop` (Tauri) and `packages/landing` (Next.js) sit outside
the Cargo workspace.

## Key decisions

- **Pure core:** `chess-core` has no I/O — position/movegen are pure
  functions, which is what makes perft goldens and engine search testable.
- **Search separated from rules:** `chess-engine` consumes the core's legal
  move list; it never generates moves itself.
- **UCI at the edge:** protocol parsing lives in `chess-cli`, so the engine
  stays embeddable (arena spawns `chess uci` as a subprocess).
- **MCP wraps the same core:** `chess mcp` tools call the identical
  board/move/best-move functions as the CLI — no parallel implementation.
- **NNUE optional:** weights file is loaded if present; material eval is
  the baseline so the engine always runs.

## Data artifacts

- `nnue_weights.bin` — repo root, produced by `crates/nnue-train`.
- `games` SQLite DB — local store populated by `download-pgn`/
  `fetch-titled*` binaries.
