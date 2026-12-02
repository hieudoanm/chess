# AGENTS.md — crates/games (`games`)

Chess.com/Lichess game data tooling: PGN download/parse, SQLite storage,
player and opening statistics. Library (`db.rs`, `explorer.rs`, `lichess.rs`,
`stats.rs`) plus binaries `games`, `download-pgn`, `parse-pgn`,
`fetch-titled`, `fetch-titled-details` under `src/bin/`.

## Commands

```bash
cargo run -p games --bin games -- --help
cargo run -p games --bin download-pgn -- --help
```

## Structure

- `database/`, `pgn/`, `players/` — committed sample/reference data used by
  tests and tooling; keep additions curated, not bulk dumps.
- `.gitignore` covers generated outputs — do not commit large downloads.

## Conventions

- Network fetches hit public Chess.com/Lichess endpoints only; respect rate
  limits and cache under the crate's data dirs.
- SQLite schema changes must be migratable — existing `games` databases in
  the wild must keep opening.

## Validation

`cargo test -p games`; run fetch binaries against a small `--limit`.
