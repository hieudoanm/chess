# Open Swiss Manager — seed data

The CSV files in [`csv/`](csv) are the **source of truth** for the sample
tournaments, participants, matches, groups, and federation reference list.

The desktop app consumes them through
`packages/desktop/scripts/gen-sample-data.mjs`, which regenerates
`packages/desktop/src/lib/sample-data.ts`:

```bash
cd packages/desktop
pnpm gen:sample          # CSV -> src/lib/sample-data.ts
```

This package additionally ports the same CSVs into a **normalized relational
SQLite database** so the data can be queried with real joins and foreign keys.

## Files

The CSVs mirror the SQLite tables **one-to-one**: one file per table, the same
snake_case column names, ids as foreign keys, booleans as `0`/`1`, and empty
cells for `NULL`. There are no pipe lists or JSON blobs; child rows have their
own files.

| CSV                          | Table                    | Contents                                 |
| ---------------------------- | ------------------------ | ---------------------------------------- |
| `federations.csv`            | `federations`            | FIDE federation code → name (reference)  |
| `players.csv`                | `players`                | Unique people, one row per person        |
| `tournaments.csv`            | `tournaments`            | Competition/series (e.g. FIDE World Cup) |
| `tournament_editions.csv`    | `tournament_editions`    | A running of a series (e.g. … 2025)      |
| `tournament_tiebreakers.csv` | `tournament_tiebreakers` | Ordered tiebreakers per edition          |
| `groups.csv`                 | `groups`                 | Group-stage groups                       |
| `participants.csv`           | `participants`           | Edition entries (player + event data)    |
| `matches.csv`                | `matches`                | Pairings, scores, bracket slots          |
| `games.csv`                  | `games`                  | Per-game scores for a match              |

Loading a CSV into its table is a straight column-for-column insert.

## Setup

Requires [uv](https://docs.astral.sh/uv/). Python itself is pinned in
`.python-version`.

```bash
cd packages/data
uv sync                  # create .venv and install dev dependencies
```

## Build the database

```bash
uv run open-swiss-db --reset
# or: uv run python -m open_swiss_data
```

By default this reads `csv/` and writes `build/open-swiss-manager.db`. Both are
configurable:

```bash
uv run open-swiss-db --csv-dir csv --db build/open-swiss-manager.db --reset
```

The run is transactional and idempotent: rows are cleared and reloaded, then
foreign keys, same-edition references, duplicate pairings, capacity, and
date/year agreement are validated. It exits non-zero if any check fails. The
porter also refuses to load into a database from a different schema version
unless `--reset` is passed.

## Schema

See [`src/open_swiss_data/schema.sql`](src/open_swiss_data/schema.sql). The
normalized tables are:

- `federations`
- `players` — unique person; `name` is a display label, `family_name` /
  `given_name` are sortable parts, `fide_id` is optional
- `tournaments` — competition/series, e.g. `FIDE World Cup`
- `tournament_editions` — a running of a series, e.g. `FIDE World Cup 2025`,
  FK to `tournaments`; carries format, year, venue, status, and
  `sequence` (leg when a series runs more than once per year)
- `tournament_tiebreakers` — FK to `tournament_editions`
- `groups` — FK to `tournament_editions`
- `participants` — edition entry, FK to `players`, `tournament_editions`,
  `federations`, and `groups`
- `matches` (FKs to `tournament_editions`/`participants`) + `games`

`players.id` is stable across events, so the same person is one row. Ratings,
seeds, and federation live on `participants`, since they change per tournament.
Group membership is `participants.group_id`, so no separate membership table is
needed. Each edition links to a single series row, so several editions of the
same competition share one `tournaments` row.

### Integrity rules

- `UNIQUE (tournament_id, year, sequence)` allows several legs of a series in
  one year while still preventing accidental duplicates.
- Triggers enforce that a participant's `group_id` and a match's players and
  winner belong to the **same edition** as the row that references them.
- `CHECK` constraints reject self-pairings, reversed date ranges, and a `year`
  that disagrees with `start_date`.
- `max_entries` is the entry limit: players for individual events, teams for
  team events such as the Chess Olympiad. Some editions are catalogue-only
  (no entries/matches); they stay in the database but are not emitted into the
  desktop app's sample data.
- `best_of`, `scoring_rule`, and `games` are optional and only used when a
  match is scored as a series of games rather than a single result.
- The DB/CSV call a board result a `game`; the desktop model still names a
  match's series of games `Match.sets` (the UI labels them “Games”). The
  generator maps `games.game_index` rows onto that field.

There is also [`schema.dbml`](schema.dbml) and a relationship diagram in
[`docs/relationships.md`](docs/relationships.md). A test in
`tests/test_port.py` fails if either drifts from `schema.sql`.

## Tests

```bash
uv run pytest
uv run ruff check .
uv run ruff format --check .
```

The tests port the CSVs into a temporary database and assert referential
integrity, same-edition references, schema-version handling, normalization,
and that a second run is idempotent. They derive expected row counts from the
CSVs, so adding data does not break them.
