# 09 — Testing Strategy

- **Perft goldens** — `chess bench` depths 1–3 must equal 20/400/8902;
  this is the primary movegen correctness gate.
- **Unit/integration** — `cargo test` across all crates (movegen, rules,
  search, UCI parsing, PGN).
- **Arena validation** — strength checked empirically vs Stockfish via
  `arena` at fixed depth/skill.
- **JS packages** — landing/desktop have their own test/typecheck gates.
- **Acceptance:** perft green + `cargo test` green + UCI round-trip works.
