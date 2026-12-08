-- Relational schema for the Open Swiss Manager seed data.
-- CSV files in packages/data/csv are the source of truth and mirror these
-- tables one-to-one; the database is rebuilt by `uv run open-swiss-db --reset`.
--
-- Bump PRAGMA user_version whenever this file changes: the porter refuses to
-- load into a database created by a different schema version.

PRAGMA foreign_keys = ON;
PRAGMA user_version = 6;

CREATE TABLE IF NOT EXISTS federations (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

-- One row per person; the same player can enter many tournaments.
-- `name` is a display label only and is deliberately NOT unique: two people
-- can share a name. `family_name`/`given_name` are the sortable parts.
CREATE TABLE IF NOT EXISTS players (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  family_name TEXT NOT NULL,
  given_name  TEXT NOT NULL,
  title       TEXT,
  fide_id     INTEGER UNIQUE
);

-- A competition/series, e.g. "FIDE World Cup". This is reference data.
CREATE TABLE IF NOT EXISTS tournaments (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  is_sample   INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1))
);

-- A specific running of a series, e.g. "FIDE World Cup 2025".
-- `sequence` distinguishes multiple events of one series in the same year
-- (legs, rapid+blitz, etc.); it is 1 when a series runs once per year.
CREATE TABLE IF NOT EXISTS tournament_editions (
  id                  TEXT PRIMARY KEY,
  tournament_id       TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  sequence            INTEGER NOT NULL DEFAULT 1 CHECK (sequence > 0),
  name                TEXT NOT NULL,
  description         TEXT NOT NULL DEFAULT '',
  format              TEXT NOT NULL CHECK (format IN (
    'single-elimination', 'double-elimination', 'round-robin',
    'swiss', 'group-stage', 'double-round-robin'
  )),
  status              TEXT NOT NULL CHECK (status IN (
    'draft', 'upcoming', 'in-progress', 'completed', 'cancelled'
  )),
  max_entries         INTEGER NOT NULL CHECK (max_entries > 0),
  best_of             INTEGER CHECK (best_of IN (1, 3, 5)),
  scoring_rule        TEXT CHECK (scoring_rule IN ('standard', 'sets')),
  third_place_playoff INTEGER NOT NULL DEFAULT 0 CHECK (third_place_playoff IN (0, 1)),
  created_at          INTEGER NOT NULL,
  updated_at          INTEGER NOT NULL,
  start_date          INTEGER,
  end_date            INTEGER,
  is_sample           INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1)),
  year                INTEGER CHECK (year BETWEEN 1850 AND 2100),
  venue               TEXT,
  UNIQUE (tournament_id, year, sequence),
  CHECK (updated_at >= created_at),
  CHECK (start_date IS NULL OR created_at <= start_date),
  CHECK (end_date IS NULL OR (start_date IS NOT NULL AND end_date >= start_date)),
  CHECK (end_date IS NULL OR end_date <= updated_at),
  CHECK (
    start_date IS NULL
    OR year = CAST(strftime('%Y', start_date / 1000, 'unixepoch') AS INTEGER)
  )
);

CREATE TABLE IF NOT EXISTS groups (
  id                    TEXT PRIMARY KEY,
  tournament_edition_id TEXT NOT NULL REFERENCES tournament_editions(id) ON DELETE CASCADE,
  name                  TEXT NOT NULL,
  UNIQUE (tournament_edition_id, name),
  -- Redundant for the PK but lets other tables reference (id, edition).
  UNIQUE (id, tournament_edition_id)
);

-- A tournament entry: links a unique player to one edition with the
-- event-specific seed, rating, federation, and (for group stages) group.
CREATE TABLE IF NOT EXISTS participants (
  id                    TEXT PRIMARY KEY,
  tournament_edition_id TEXT NOT NULL REFERENCES tournament_editions(id) ON DELETE CASCADE,
  player_id             TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  seed                  INTEGER,
  rating                INTEGER,
  federation_code       TEXT REFERENCES federations(code) ON DELETE SET NULL,
  group_id              TEXT REFERENCES groups(id) ON DELETE SET NULL,
  UNIQUE (tournament_edition_id, seed),
  UNIQUE (tournament_edition_id, player_id),
  UNIQUE (id, tournament_edition_id)
);

CREATE TABLE IF NOT EXISTS matches (
  id                    TEXT PRIMARY KEY,
  tournament_edition_id TEXT NOT NULL REFERENCES tournament_editions(id) ON DELETE CASCADE,
  round                 INTEGER NOT NULL CHECK (round > 0),
  bracket               TEXT CHECK (bracket IN ('winners', 'losers', 'final')),
  slot_index            INTEGER,
  participant1_id       TEXT REFERENCES participants(id) ON DELETE SET NULL,
  participant2_id       TEXT REFERENCES participants(id) ON DELETE SET NULL,
  participant1_score    REAL,
  participant2_score    REAL,
  winner_id             TEXT REFERENCES participants(id) ON DELETE SET NULL,
  status                TEXT NOT NULL CHECK (status IN (
    'scheduled', 'in-progress', 'completed', 'postponed', 'walkover'
  )),
  scheduled_at          INTEGER,
  venue                 TEXT,
  is_third_place_match  INTEGER NOT NULL DEFAULT 0 CHECK (is_third_place_match IN (0, 1)),
  CHECK (winner_id IS NULL OR winner_id = participant1_id OR winner_id = participant2_id),
  CHECK (participant1_id IS NULL OR participant2_id IS NULL
         OR participant1_id <> participant2_id),
  UNIQUE (tournament_edition_id, round, participant1_id, participant2_id)
);

CREATE TABLE IF NOT EXISTS games (
  match_id   TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  game_index INTEGER NOT NULL CHECK (game_index >= 0),
  p1_score   INTEGER NOT NULL,
  p2_score   INTEGER NOT NULL,
  PRIMARY KEY (match_id, game_index)
);

CREATE TABLE IF NOT EXISTS tournament_tiebreakers (
  tournament_edition_id TEXT NOT NULL REFERENCES tournament_editions(id) ON DELETE CASCADE,
  position              INTEGER NOT NULL CHECK (position >= 0),
  tiebreaker            TEXT NOT NULL CHECK (tiebreaker IN (
    'buchholz', 'sonneborn-berger', 'average', 'progress', 'head-to-head'
  )),
  PRIMARY KEY (tournament_edition_id, position)
);

-- --- same-edition integrity ------------------------------------------------
-- Plain foreign keys only guarantee that a referenced participant/group
-- exists, not that it belongs to the same edition as the row referencing it.
-- These triggers enforce the cross-table, same-edition invariant that a
-- composite foreign key cannot express here without breaking ON DELETE SET
-- NULL semantics.

CREATE TRIGGER IF NOT EXISTS trg_participants_group_edition_insert
BEFORE INSERT ON participants
FOR EACH ROW WHEN NEW.group_id IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'participants.group_id belongs to another edition')
  WHERE (SELECT tournament_edition_id FROM groups WHERE id = NEW.group_id)
        IS NOT NEW.tournament_edition_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_participants_group_edition_update
BEFORE UPDATE OF group_id, tournament_edition_id ON participants
FOR EACH ROW WHEN NEW.group_id IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'participants.group_id belongs to another edition')
  WHERE (SELECT tournament_edition_id FROM groups WHERE id = NEW.group_id)
        IS NOT NEW.tournament_edition_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_matches_participant_edition_insert
BEFORE INSERT ON matches
FOR EACH ROW
BEGIN
  SELECT RAISE(ABORT, 'match participant belongs to another edition')
  WHERE EXISTS (
    SELECT 1 FROM participants p
    WHERE p.id IN (NEW.participant1_id, NEW.participant2_id, NEW.winner_id)
      AND p.tournament_edition_id IS NOT NEW.tournament_edition_id
  );
END;

CREATE TRIGGER IF NOT EXISTS trg_matches_participant_edition_update
BEFORE UPDATE OF participant1_id, participant2_id, winner_id, tournament_edition_id
ON matches
FOR EACH ROW
BEGIN
  SELECT RAISE(ABORT, 'match participant belongs to another edition')
  WHERE EXISTS (
    SELECT 1 FROM participants p
    WHERE p.id IN (NEW.participant1_id, NEW.participant2_id, NEW.winner_id)
      AND p.tournament_edition_id IS NOT NEW.tournament_edition_id
  );
END;

CREATE INDEX IF NOT EXISTS idx_players_name ON players(name);
CREATE INDEX IF NOT EXISTS idx_editions_tournament ON tournament_editions(tournament_id);
CREATE INDEX IF NOT EXISTS idx_editions_year ON tournament_editions(year);
CREATE INDEX IF NOT EXISTS idx_participants_edition ON participants(tournament_edition_id);
CREATE INDEX IF NOT EXISTS idx_participants_player ON participants(player_id);
CREATE INDEX IF NOT EXISTS idx_participants_federation ON participants(federation_code);
CREATE INDEX IF NOT EXISTS idx_participants_group ON participants(group_id);
CREATE INDEX IF NOT EXISTS idx_groups_edition ON groups(tournament_edition_id);
CREATE INDEX IF NOT EXISTS idx_matches_edition ON matches(tournament_edition_id);
CREATE INDEX IF NOT EXISTS idx_matches_participant1 ON matches(participant1_id);
CREATE INDEX IF NOT EXISTS idx_matches_participant2 ON matches(participant2_id);
CREATE INDEX IF NOT EXISTS idx_matches_winner ON matches(winner_id);
