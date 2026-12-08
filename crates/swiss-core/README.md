# swiss-core

Core library for OpenSwissManager: tournament types, the schedule engine,
Dutch-style Swiss pairing, chess tiebreaks, and a SQLite store.

## Modules

| Module     | Contents                                                                                                                                |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `types`    | `Format`, `Player`, `TournamentPlayer`, `GameRecord`, `Standing`, `Pairing`, `Bracket`, `Color`                                         |
| `schedule` | `schedule()` — full planned schedule for all 6 formats with `Slot` provenance; `Ctx::resolve()` fills feeder slots from completed games |
| `pairing`  | `pair_round()` — Swiss pairing (score groups, rematch avoidance, color balancing, bye); `round_robin()` circle method                   |
| `tiebreak` | Buchholz, Sonneborn-Berger, average opponent, progress; color/rematch helpers                                                           |
| `db`       | `Store` — rusqlite persistence (games, pairings, standings, export)                                                                     |

## Formats

`swiss` · `round_robin` · `double_round_robin` (legs) · `single_elimination`
(optional third-place) · `double_elimination` · `group_stage` (snake-draft
groups → knockout). `Format::parse` accepts both `snake_case` and `kebab-case`.

## Notes

- `rusqlite` is only a dependency on non-wasm targets — the crate compiles to
  `wasm32-unknown-unknown` for `swiss-wasm`.
- `schedule()` is pure: players carry their completed `games`; slots resolve
  recursively, so elimination feeders need no stored bracket state.
