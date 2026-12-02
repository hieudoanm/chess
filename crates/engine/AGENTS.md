# AGENTS.md — crates/engine (`chess-engine`)

Search engine: negamax with alpha-beta pruning over `chess-core` positions.
Library crate consumed by `chess-cli` (play/bench/UCI) and `arena`.

## Commands

```bash
cargo test -p chess-engine
cargo clippy -p chess-engine --all-targets -- -D warnings
```

## Conventions

- Search must be deterministic for a fixed depth/seed — benches and games
  depend on reproducible `bestmove`.
- No I/O in the search loop; UCI protocol handling lives in `chess-cli`.
- Keep evaluation in one place so `nnue-train` weights can be swapped in.

## Validation

`cargo test -p chess-engine`; engine strength is exercised via
`cargo run -p chess-cli -- bench` and arena matches.
