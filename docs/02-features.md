# 02 — Features

| Feature            | Crate/package     | Description                                  |
| ------------------ | ----------------- | -------------------------------------------- |
| Board & rules      | `chess-core`      | FEN, movegen, legality, check/mate/stalemate |
| Search             | `chess-engine`    | Negamax + alpha-beta, material eval          |
| CLI                | `chess-cli`       | board/moves/play/uci/mcp/bench               |
| UCI protocol       | `chess-cli`       | Standard UCI over stdin/stdout               |
| MCP server         | `chess-cli`       | Tools: new_game, get_board, moves, best_move |
| Match arena        | `arena`           | UCI engine-vs-engine tournament runner       |
| PGN tooling        | `games`           | download-pgn, parse-pgn, fetch-titled*       |
| Game database      | `games`           | Local SQLite store of games                  |
| NNUE training      | `nnue-train`      | Trains weights → `nnue_weights.bin`          |
| Desktop manager    | `chess-desktop`   | Tauri tournament manager, sql.js persistence |
| Landing site       | `chess-landing`   | Next.js static site + docs → GitHub Pages    |
