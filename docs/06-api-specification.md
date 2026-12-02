# 06 — API Specification

## UCI protocol (`chess uci`)

stdin commands → stdout replies:

```text
uci                      → id name chess … / uciok
isready                  → readyok
position startpos moves e2e4 e7e5
position fen <fen>
go depth 3               → bestmove <uci>
stop / quit
```

## CLI commands

| Command              | Purpose                                   |
| -------------------- | ----------------------------------------- |
| `chess board`        | Print starting FEN/board                  |
| `chess moves`        | List legal moves from start               |
| `chess play --depth` | Interactive play with engine suggestions  |
| `chess uci`          | UCI mode                                  |
| `chess mcp [--http]` | MCP server over stdio JSON-RPC / HTTP     |
| `chess bench`        | Perft benchmark depths 1–5                |

## MCP tools

`new_game`, `get_board` (ASCII + FEN), `get_legal_moves` (UCI),
`make_move` (UCI), `get_best_move` (depth-configurable).

## Arena

`cargo run -p arena -- <our-engine> <opponent> [games] [depth] [skill]`
— UCI engine-vs-engine match, W/L/D report.
