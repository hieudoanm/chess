# 08 — Tech Stack

| Layer        | Technology                                       |
| ------------ | ------------------------------------------------ |
| Language     | Rust 2021 edition, Cargo workspace (`crates/*`) |
| Engine       | Custom negamax + alpha-beta; NNUE eval weights  |
| Protocols    | UCI, MCP (stdio JSON-RPC / HTTP)                 |
| Data         | SQLite (games store), PGN parsing, FEN           |
| Desktop      | Tauri 2 + Next.js 16 static + sql.js             |
| Landing      | Next.js 16 static export → GitHub Pages          |
| JS tooling   | pnpm workspaces (separate from Cargo workspace)  |
| CI           | GitHub Actions: cargo tests/clippy, Pages deploy |
