# AGENTS.md — crates/arena (`arena`)

UCI match arena: pits `chess-engine` (or any UCI engine, e.g. Stockfish)
against another engine over a series of games. Library + `arena` binary;
`arena.py` is a helper script for match orchestration.

## Commands

```bash
cargo run -p arena -- --help
python3 arena.py --help   # optional orchestration helper
```

## Conventions

- Engine processes are spawned via UCI; never link engine internals.
- Match results must be recorded deterministically (PGN/JSON) for review.

## Validation

`cargo test -p arena`; smoke-run a short match against `chess-cli -- uci`.
