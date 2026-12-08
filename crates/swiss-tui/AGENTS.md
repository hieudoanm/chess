# AGENTS.md — swiss-tui

Single-binary ratatui TUI. All tournament logic lives in `swiss-core`; this
crate only renders `Store` data and forwards key presses.

## Conventions

- Pins: `ratatui =0.30.2`, `crossterm =0.29.0` (workspace pins — match other
  repos).
- Keys are handled in one `event::read` loop; keep panes as pure render
  functions of `App` state.
- No persistence here — always go through `Store`.

## Validation

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo build -p swiss-tui
```

Smoke test needs a real db: `swiss-manager new T --format swiss` + two `add`s,
then launch the TUI against that file.
