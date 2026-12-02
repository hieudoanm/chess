# 05 — Data Model

- **`Board`** — 64-square representation; `Position` adds side-to-move,
  castling rights, en-passant square, move clocks.
- **`Piece`/`PieceType`/`Color`/`Square`/`Move`/`MoveType`** — core types;
  `Square` has SAN notation; `Move` covers promotions/castling.
- **FEN** — serialization for position import/export (UCI `position fen …`).
- **PGN** — game records parsed by `games` tooling into the SQLite store.
- **NNUE weights** — `nnue_weights.bin` at repo root, produced by
  `nnue-train`, consumed by the engine when present.
- **Desktop data** — sql.js (SQLite in WASM) inside the Tauri app for
  tournament state.
