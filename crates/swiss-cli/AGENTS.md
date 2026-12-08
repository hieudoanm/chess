# AGENTS.md — swiss-cli

Thin clap CLI over `swiss-core::db::Store`. All logic lives in swiss-core —
this crate only parses args and prints.

## Conventions

- Binary name is `swiss-manager` (`[[bin]]` in Cargo.toml).
- Diagnostics to stderr via anyhow; stdout is command output only.
- Format strings come from `Format::as_str`/`fmt_name` — keep the kebab-case
  display names in sync with `Format::parse`.
- No new dependencies beyond clap/anyhow/serde_json/swiss-core.

## Validation

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo build -p swiss-cli
```

Smoke test: `cargo run -p swiss-cli -- new Test --format swiss`, `add` two
players, `pair`, `result`, `standings`.
