# chess — Product Specification

Product strategy · Functional requirements · Architecture · Data model ·
Delivery roadmap

> This document is the product-strategy source. The normative implementation set
> is [`00`–`12`](#normative-documents). Where this document and the numbered
> documents disagree on implementation detail, the numbered documents govern.

## Normative documents

| #   | Document                                                 | Governs                                                      |
| --- | -------------------------------------------------------- | ------------------------------------------------------------ |
| 00  | [`00-overview.md`](00-overview.md)                       | Product vision and scope                                     |
| 01  | [`01-requirements.md`](01-requirements.md)               | Functional/non-functional requirements                       |
| 02  | [`02-features.md`](02-features.md)                       | User-visible behaviour                                       |
| 03  | [`03-user-stories.md`](03-user-stories.md)               | User goals and acceptance scenarios                          |
| 04  | [`04-architecture.md`](04-architecture.md)               | Crate boundaries, engine pipeline, workspace graph           |
| 05  | [`05-data-model.md`](05-data-model.md)                   | Board/position/move model, FEN, PGN, NNUE weights            |
| 06  | [`06-api-specification.md`](06-api-specification.md)     | UCI protocol, MCP tools, CLI commands                        |
| 07  | [`07-ui-ux-design.md`](07-ui-ux-design.md)               | Desktop tournament manager, landing site UX                  |
| 08  | [`08-tech-stack.md`](08-tech-stack.md)                   | Allowed technologies and dependency policy                   |
| 09  | [`09-testing-strategy.md`](09-testing-strategy.md)       | Test layers, perft goldens, acceptance criteria              |
| 10  | [`10-implementation-plan.md`](10-implementation-plan.md) | Phased delivery plan                                         |
| 11  | [`11-deployment.md`](11-deployment.md)                   | CI, releases, GitHub Pages, desktop packaging                |
| 12  | [`12-operations.md`](12-operations.md)                   | Operations: monitoring, security, rollback                   |

---

## 1. Product vision

A multi-crate Rust chess engine with a CLI (UCI + MCP), a UCI match arena,
PGN/database tooling for Chess.com and Lichess data, an NNUE weight
trainer, plus a Tauri tournament-manager desktop app and a Next.js
landing/docs site.

## 2. Target users

| Persona            | Primary need                            | Desired outcome                        |
| ------------------ | --------------------------------------- | -------------------------------------- |
| Chess engine dev   | Correct, fast move generation + search  | `chess-core`/`chess-engine` crates     |
| Arena user         | Pit the engine against Stockfish et al. | `arena` match reports                  |
| Data researcher    | Titled-game PGN data + local DB         | `games` tooling + SQLite store         |
| Desktop player     | Tournament management                   | `chess-desktop` Tauri app              |
| LLM/agent          | Engine as tools                         | `chess mcp` stdio server               |

## 3. Scope and priorities

- **P0** — Legal move generation, perft-correct rules, negamax+alpha-beta,
  UCI protocol, CLI commands, perft benchmarks.
- **P1** — NNUE evaluation, MCP server, arena, games tooling, desktop app,
  landing site.

## 4. Functional requirements

See [`01-requirements.md`](01-requirements.md).

## 5. User journeys

### Journey A — Play vs the engine

1. `chess play --depth 3` → interactive game with engine recommendations.

### Journey B — Benchmark correctness

1. `chess bench` → perft depths 1–5; depths 1–3 must equal 20/400/8902.

### Journey C — Match vs Stockfish

1. `cargo run -p arena -- chess stockfish 10 3` → W/L/D report.

## 6. Application surface

| Surface          | Purpose                                        |
| ---------------- | ---------------------------------------------- |
| `chess` CLI      | board/moves/play/uci/mcp/bench                 |
| `arena`          | UCI match arena vs external engines            |
| `games` tooling  | PGN download/parse, titled-player fetch, SQLite |
| `nnue-train`     | Train NNUE weights → `nnue_weights.bin`        |
| `chess-desktop`  | Tauri 2 tournament manager (Next.js + sql.js)  |
| `chess-landing`  | Next.js static site → GitHub Pages             |

## 7. Technical architecture

See [`04-architecture.md`](04-architecture.md) and [`architecture.md`](architecture.md).

## 8. Current implementation status

All six crates implemented; perft depths 1–3 verified (20/400/8902);
UCI, MCP, arena, games tooling and NNUE trainer functional; desktop and
landing packages present.

## 9. Non-functional requirements

See [`01-requirements.md`](01-requirements.md).

## 10. Design and UX

See [`07-ui-ux-design.md`](07-ui-ux-design.md).

## 11. Testing strategy

See [`09-testing-strategy.md`](09-testing-strategy.md).

## 12. Deployment

See [`11-deployment.md`](11-deployment.md) and [`12-operations.md`](12-operations.md).

## 13. Contributing

See [`CONTRIBUTING.md`](../CONTRIBUTING.md) and [`AGENTS.md`](../AGENTS.md).

## 14. License

See [LICENSE](../LICENSE) (MIT).
