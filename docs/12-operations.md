# 12 — Operations

- **Correctness gate:** never merge movegen/rules changes without
  `chess bench` perft depths 1–3 matching 20/400/8902.
- **NNUE weights:** `nnue_weights.bin` is a build artifact — regenerate
  with `nnue-train`, don't hand-edit; engine must run without it (falls
  back to material eval).
- **External data:** games tooling hits public Chess.com/Lichess APIs —
  respect rate limits; the SQLite store is local-only.
- **Rollback:** engine crates are libraries — revert the commit; no
  persisted state to migrate (except desktop sql.js data, app-managed).

---

## Build & test

```bash
cargo build --workspace
cargo test --workspace
cargo run -p chess-cli -- bench        # perft 1-5; 1-3 must be 20/400/8902
cargo run -p chess-cli -- uci          # UCI smoke test
cargo run -p arena -- chess stockfish 10 3
```

JS packages (separate pnpm workspace):

```bash
pnpm install
pnpm --filter chess-desktop dev
pnpm --filter chess-landing build
```

## NNUE weights

```bash
cargo run -p nnue-train   # writes nnue_weights.bin at repo root
```

The engine uses the file when present; absent → material eval. Treat the
bin as a generated artifact (large, regenerable).

## Game data

`games`/`download-pgn`/`fetch-titled*` pull public Chess.com/Lichess
data into a local SQLite DB — expect rate limits; run fetches
incrementally.

## Release

- CLI/engine: release binaries via GitHub Releases.
- Landing: CI deploys `packages/landing/out` to GitHub Pages (`/chess`).
- Desktop: Tauri bundling is manual/separate from the Cargo workspace.

## Debugging

- Movegen bugs: reduce to a FEN and check `chess moves`/`board` output;
  perft counts isolate the ply where divergence starts.
- UCI issues: speak the protocol manually over stdin before debugging
  GUIs/arena.
- MCP issues: reproduce over stdio (`chess mcp`) with JSON-RPC lines.
