# OpenSwissManager documentation

**OpenSwissManager** is a Swiss-system chess tournament manager — Dutch-style
pairing, Buchholz/Sonneborn-Berger tiebreaks, and SQLite storage — shipped as a
Rust CLI (`swiss-manager`) and a Tauri desktop app.

## Sections

- **Getting started** — install the `swiss-manager` binary and run your first
  tournament.
- **Concepts** — tournament formats and how they map to real events.
- **Guides** — per-platform install instructions for the CLI and desktop app.

## Crates

| Crate        | Purpose                          |
| ------------ | -------------------------------- |
| `swiss-core` | Pairing, tiebreaks, SQLite store |
| `swiss-cli`  | `swiss-manager` binary           |

## Concepts

- [Tournament formats](concepts/formats.md)

## Installation guides

- [CLI on macOS (Apple Silicon)](guides/how-to-install-cli-macos-silicon.md)
- [CLI on macOS (Intel)](guides/how-to-install-cli-macos-intel.md)
- [CLI on Linux](guides/how-to-install-cli-linux.md)
- [CLI on Windows](guides/how-to-install-cli-windows.md)
- [Desktop app on macOS (Apple Silicon)](guides/how-to-install-desktop-macos-silicon.md)
- [Desktop app on macOS (Intel)](guides/how-to-install-desktop-macos-intel.md)
- [Desktop app on Linux](guides/how-to-install-desktop-linux.md)
- [Desktop app on Windows](guides/how-to-install-desktop-windows.md)
