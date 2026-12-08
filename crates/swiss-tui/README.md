# swiss-tui

`swiss-tui` — terminal UI for OpenSwissManager tournaments (ratatui +
crossterm), read-oriented with light interaction.

## Usage

```bash
cargo run -p swiss-tui -- --db swiss-manager.db
```

Three panes: tournament list (left), standings with Buchholz/S-B/avg
(center), latest round pairings (right). Keys: `j`/`k` move selection,
`p` pair next round, `r` refresh, `q` quit.

## Notes

- Data comes from `swiss-core::db::Store` — same SQLite file the CLI uses
  (`--db`, default `swiss-manager.db`).
- `p` calls `Store::pair_round`, which is schedule-driven: works for every
  format, not just Swiss.

## Validation

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo build -p swiss-tui
```
