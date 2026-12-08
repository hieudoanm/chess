# AGENTS.md — swiss-core

Pure Rust library: tournament types, schedule/pairing engines, tiebreaks,
SQLite store. No binary of its own.

## Structure

- `src/types.rs` — `Format` (6 variants), `Player` (title/rating/fide_id/
  seed/group), `TournamentPlayer` (player + points + `GameRecord`s),
  `Standing`, `Pairing`, `Bracket`
- `src/schedule.rs` — `schedule(format, players, opts) -> Schedule`:
  `PlannedRound`s of `PlannedPair`s whose `Slot`s (`player` / `winner` /
  `loser` / `group_top`) resolve via `Ctx::resolve` against recorded games.
  Swiss delegates per-round pairing to `pairing::pair_round` on simulated
  history
- `src/pairing.rs` — Dutch-system-lite Swiss pairing + circle-method
  round-robin
- `src/tiebreak.rs` — Buchholz, Sonneborn-Berger, average, progress
- `src/db.rs` — `Store` (rusqlite, `cfg(not(wasm32))`): tournaments, players,
  games, schedule-driven `pair_round`, `record_result`, `standings`, `export`

## Conventions

- Everything is index-based: `Slot::Player.index` and `GroupPlan.members`
  refer to the `players` slice order passed to `schedule()`.
- Scores are `f64` points (1 / 0.5 / 0); elimination formats treat draws as
  unresolved (no winner).
- `rusqlite` must stay behind `cfg(not(target_arch = "wasm32"))` —
  `swiss-wasm` builds this crate for wasm32.
- Keep it dependency-light; serde/serde_json/anyhow only.

## Validation

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test -p swiss-core
```

Schedule tests live in `src/schedule.rs` (`#[cfg(test)]`): single/double
elimination, group stage, Swiss next-round emission.
