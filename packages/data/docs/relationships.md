# Relationships

```mermaid
erDiagram
  FEDERATIONS {
    varchar code PK
    varchar name
  }

  PLAYERS {
    varchar id PK
    varchar name
    varchar family_name
    varchar given_name
    varchar title
    integer fide_id UK
  }

  TOURNAMENTS {
    varchar id PK
    varchar name
    varchar description
    boolean is_sample
  }

  TOURNAMENT_EDITIONS {
    varchar id PK
    varchar tournament_id FK
    integer sequence
    varchar name
    varchar format
    varchar status
    integer max_entries
    integer year
    varchar venue
  }

  TOURNAMENT_TIEBREAKERS {
    varchar tournament_edition_id PK,FK
    integer position PK
    varchar tiebreaker
  }

  GROUPS {
    varchar id PK
    varchar tournament_edition_id FK
    varchar name
  }

  PARTICIPANTS {
    varchar id PK
    varchar tournament_edition_id FK
    varchar player_id FK
    integer seed
    integer rating
    varchar federation_code FK
    varchar group_id FK
  }

  MATCHES {
    varchar id PK
    varchar tournament_edition_id FK
    integer round
    varchar bracket
    varchar participant1_id FK
    varchar participant2_id FK
    varchar winner_id FK
    varchar status
    real participant1_score
    real participant2_score
  }

  GAMES {
    varchar match_id PK,FK
    integer game_index PK
    integer p1_score
    integer p2_score
  }

  TOURNAMENTS        ||--o{ TOURNAMENT_EDITIONS : "has editions"
  TOURNAMENT_EDITIONS ||--o{ PARTICIPANTS : "has entries"
  TOURNAMENT_EDITIONS ||--o{ GROUPS : "has groups"
  TOURNAMENT_EDITIONS ||--o{ MATCHES : "has matches"
  TOURNAMENT_EDITIONS ||--o{ TOURNAMENT_TIEBREAKERS : "configures"
  FEDERATIONS        ||--o{ PARTICIPANTS : "registers under"
  PLAYERS            ||--o{ PARTICIPANTS : "enters"
  GROUPS             ||--o{ PARTICIPANTS : "assigns members"
  PARTICIPANTS       ||--o{ MATCHES : "plays as participant 1"
  PARTICIPANTS       ||--o{ MATCHES : "plays as participant 2"
  PARTICIPANTS       ||--o{ MATCHES : "wins"
  MATCHES            ||--o{ GAMES : "has games"
```

## Series vs. editions

`TOURNAMENTS` is a competition/series (`FIDE World Cup`); `TOURNAMENT_EDITIONS`
is a specific running of it (`FIDE World Cup 2025`, `FIDE World Cup 2023`).
Every edition points at exactly one series, so all of a competition's history
shares a single series row while each edition keeps its own format, year,
venue, and status. Entries, groups, matches, and tiebreakers all belong to an
edition, not directly to the series.

A series can run more than once in a year (legs, rapid + blitz); `sequence`
distinguishes those editions. It is `1` when a series runs once per year, and
`UNIQUE (tournament_id, year, sequence)` replaces the old one-per-year limit.

## Players vs. participants

The same person is exactly one `PLAYERS` row. `PARTICIPANTS` is the
edition-entry table, so `Carlsen Magnus` appears once in `PLAYERS` and once per
edition he entered in `PARTICIPANTS`, each with its own seed, rating,
federation, and (optionally) group.

`PLAYERS.name` is a display label and is intentionally not unique — two people
can share a name. Identity is the stable `id`; `family_name`/`given_name` are
stored separately for sorting. `fide_id` is optional sample data.

`GROUPS` membership is stored on `PARTICIPANTS.group_id`: a participant belongs
to at most one group, so a separate membership join table would duplicate the
same fact. Groups themselves belong to an edition.

Matches reference `PARTICIPANTS` rather than `PLAYERS` because a pairing is
specific to one edition entry. Three FKs point from `MATCHES` to `PARTICIPANTS`
(`participant1_id`, `participant2_id`, `winner_id`).

## Same-edition integrity

A plain foreign key only proves that the referenced participant or group
exists. Triggers in `schema.sql` additionally require that a participant's
group, and a match's two players and winner, belong to the same edition as the
row referencing them. The porter re-checks these invariants (and duplicate
pairings, self-pairings, capacity, and year/date agreement) after loading.

## `games` vs. the app's `sets`

The database and CSVs call a single board result a **game** (`games` table,
`game_index`). The desktop model still names the series of games on a match
`Match.sets` and the UI labels them “Games”. The generator maps each
`games` row onto that field, so the two names describe the same data.
