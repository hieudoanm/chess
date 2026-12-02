# 12 — Operations

See [`operations.md`](operations.md) for the runbook.

- **Correctness gate:** never merge movegen/rules changes without
  `chess bench` perft depths 1–3 matching 20/400/8902.
- **NNUE weights:** `nnue_weights.bin` is a build artifact — regenerate
  with `nnue-train`, don't hand-edit; engine must run without it (falls
  back to material eval).
- **External data:** games tooling hits public Chess.com/Lichess APIs —
  respect rate limits; the SQLite store is local-only.
- **Rollback:** engine crates are libraries — revert the commit; no
  persisted state to migrate (except desktop sql.js data, app-managed).
