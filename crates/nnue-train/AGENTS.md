# AGENTS.md — crates/nnue-train (`nnue-train`)

NNUE (Efficiently Updatable Neural Network) weight trainer. Produces
`nnue_weights.bin` at the repo root, consumed by `chess-engine`.

## Commands

```bash
cargo run -p nnue-train -- --help
cargo test -p nnue-train
```

## Structure

- `src/main.rs` — CLI entry (clap)
- `src/nnue.rs` — network architecture, feature set, training loop

## Conventions

- The weight format is a contract with `chess-core`/`chess-engine` — any
  layout change must update the loader in lockstep.
- Training must be deterministic for a fixed seed/dataset.

## Validation

`cargo test -p nnue-train`; a trained `nnue_weights.bin` must load and play
via `chess-cli`.
