# 03 — User Stories

- **As a chess player**, I want `chess play --depth 3` to give me engine
  moves so I can train. *Acceptance:* legal moves accepted in UCI/SAN,
  engine replies at the configured depth.
- **As an engine author**, I want `chess uci` to speak standard UCI so my
  engine plugs into GUIs. *Acceptance:* `position`/`go`/`bestmove` round-trip.
- **As a tester**, I want `chess bench` perft to match published values so
  movegen regressions are caught instantly.
- **As a data analyst**, I want titled-player PGNs in SQLite so I can
  study master games locally.
- **As an LLM user**, I want `chess mcp` tools so an assistant can inspect
  and play positions.
