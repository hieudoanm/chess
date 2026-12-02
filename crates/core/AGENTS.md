# AGENTS.md — crates/core (`chess-core`)

Board representation, move generation, rules, FEN, perft, and shared chess
types. Pure library — no I/O, no CLI concerns.

## Commands

```bash
cargo test -p chess-core
cargo clippy -p chess-core --all-targets -- -D warnings
cargo fmt -p chess-core -- --check
```

## Structure

- `src/board.rs`, `position.rs`, `piece.rs`, `square.rs`, `color.rs`, `mv.rs` — core types
- `src/move_gen.rs` — legal move generation
- `src/rules.rs` — game rules (castling, en passant, promotion, check/mate)
- `src/perft.rs` — perft node counting (benchmark correctness oracle)
- `src/notation.rs`, `eco.rs`, `rating.rs`, `pairing.rs` — SAN/ECOrating helpers
- `src/nnue.rs` — NNUE feature mapping types shared with `nnue-train`
- `src/variants/` — variant support

## Conventions

- No allocations in hot paths where avoidable; movegen must stay fast.
- `chess bench` perft depths 1–3 must match published values (20, 400, 8902).
- Keep the crate dependency-light; engine/search logic lives in `chess-engine`.

## Validation

`cargo test -p chess-core` + workspace `cargo clippy --workspace --all-targets -- -D warnings`.
