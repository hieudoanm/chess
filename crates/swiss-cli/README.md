# swiss-cli

`swiss-manager` — command-line tournament administration on top of
`swiss-core`'s SQLite `Store`.

## Commands

```text
swiss-manager new "Name" [--format swiss|round-robin|single-elimination|
    double-elimination|group-stage|double-round-robin]
    [--rounds N] [--groups N] [--third-place] [--legs N]
swiss-manager list
swiss-manager show <id>
swiss-manager add <tid> "Name" [--title GM] [--rating 2500]
    [--fide-id 12345] [--seed 1] [--group A]
swiss-manager pair <tid>            # pair + persist next round
swiss-manager games <tid> <round>   # show a round's pairings
swiss-manager result <tid> <round> "White" "Black" <1|0.5|0>
swiss-manager standings <tid>       # W/D/L + Buchholz/S-B/avg
swiss-manager schedule <tid>        # planned schedule as JSON
swiss-manager export <tid>          # tournament JSON
```

Global flag: `--db <path>` (default `swiss-manager.db` in cwd).

## Notes

- `pair`/`result`/`standings` go through `Store`, which delegates pairing to
  `swiss-core`'s schedule engine — all six formats work identically to the
  desktop app.
- `result` takes White's score; record draws as `0.5`.

## Validation

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo build -p swiss-cli
cargo run -p swiss-cli -- --help
```
