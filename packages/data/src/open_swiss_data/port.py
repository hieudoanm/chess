"""Port the CSV source of truth into a normalized SQLite database.

The CSV files under ``packages/data/csv`` remain the source of truth and mirror
the SQLite tables one-to-one: one file per table, with the same snake_case
columns and foreign-key ids. This module rebuilds the database
(``build/open-swiss-manager.db`` by default) from them.
"""

from __future__ import annotations

import csv
import re
import sqlite3
from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

SCHEMA_PATH = Path(__file__).with_name("schema.sql")


def _schema_version(path: Path = SCHEMA_PATH) -> int:
    """Read the schema version declared by ``PRAGMA user_version``."""
    match = re.search(
        r"PRAGMA\s+user_version\s*=\s*(\d+)", path.read_text(encoding="utf-8")
    )
    if match is None:
        raise RuntimeError(f"no PRAGMA user_version in {path}")
    return int(match.group(1))


SCHEMA_VERSION = _schema_version()

# One CSV per table.
CSV_FILES = (
    "federations.csv",
    "players.csv",
    "tournaments.csv",
    "tournament_editions.csv",
    "tournament_tiebreakers.csv",
    "groups.csv",
    "participants.csv",
    "matches.csv",
    "games.csv",
)

# Parent tables first for insertion; reversed for deletion.
TABLE_ORDER = (
    "federations",
    "players",
    "tournaments",
    "tournament_editions",
    "tournament_tiebreakers",
    "groups",
    "participants",
    "matches",
    "games",
)


@dataclass(frozen=True)
class PortStats:
    """Row counts produced by a port run."""

    tables: Mapping[str, int]

    def __str__(self) -> str:
        return "\n".join(f"  {name}: {count}" for name, count in self.tables.items())


# --- value coercion ------------------------------------------------------


def _clean(value: str | None) -> str | None:
    if value is None:
        return None
    trimmed = value.strip()
    return trimmed or None


def _required(value: str | None, field: str) -> str:
    cleaned = _clean(value)
    if cleaned is None:
        raise ValueError(f"missing required field: {field}")
    return cleaned


def _int(value: str | None) -> int | None:
    cleaned = _clean(value)
    return None if cleaned is None else int(cleaned)


def _required_int(value: str | None, field: str) -> int:
    parsed = _int(value)
    if parsed is None:
        raise ValueError(f"missing required integer: {field}")
    return parsed


def _float(value: str | None) -> float | None:
    cleaned = _clean(value)
    return None if cleaned is None else float(cleaned)


def _bool(value: str | None) -> int:
    """SQLite-style booleans: 1/0, also accepting true/false."""
    cleaned = _clean(value)
    if cleaned is None:
        return 0
    lowered = cleaned.lower()
    if lowered in {"1", "true"}:
        return 1
    if lowered in {"0", "false"}:
        return 0
    raise ValueError(f"invalid boolean: {value!r}")


def _read(csv_dir: Path, name: str) -> Iterable[dict[str, str]]:
    with (csv_dir / name).open(newline="", encoding="utf-8") as handle:
        yield from csv.DictReader(handle)


# --- connection / schema -------------------------------------------------


def connect(db_path: Path | str) -> sqlite3.Connection:
    path = Path(db_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def create_schema(connection: sqlite3.Connection) -> None:
    connection.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
    connection.commit()


def ensure_schema_version(connection: sqlite3.Connection) -> None:
    """Reject a database created by an incompatible schema version.

    ``CREATE TABLE IF NOT EXISTS`` silently keeps old tables, so loading into
    an outdated database can fail halfway through. Callers should either pass
    ``reset=True`` or delete the database file.
    """
    version = connection.execute("PRAGMA user_version").fetchone()[0]
    if version not in (0, SCHEMA_VERSION):
        raise RuntimeError(
            f"database schema version {version} does not match "
            f"{SCHEMA_VERSION}; rebuild with --reset"
        )


def _insert(
    connection: sqlite3.Connection,
    table: str,
    columns: tuple[str, ...],
    rows: list[tuple[object, ...]],
) -> None:
    if not rows:
        return
    placeholders = ", ".join("?" for _ in columns)
    sql = f"INSERT INTO {table} ({', '.join(columns)}) VALUES ({placeholders})"
    connection.executemany(sql, rows)


# --- loaders -------------------------------------------------------------


def _load_federations(connection: sqlite3.Connection, csv_dir: Path) -> None:
    rows = [
        (
            _required(r.get("code"), "federations.code"),
            _required(r.get("name"), "federations.name"),
        )
        for r in _read(csv_dir, "federations.csv")
    ]
    _insert(connection, "federations", ("code", "name"), rows)


def _load_players(connection: sqlite3.Connection, csv_dir: Path) -> None:
    rows = [
        (
            _required(r.get("id"), "players.id"),
            _required(r.get("name"), "players.name"),
            _required(r.get("family_name"), "players.family_name"),
            _required(r.get("given_name"), "players.given_name"),
            _clean(r.get("title")),
            _int(r.get("fide_id")),
        )
        for r in _read(csv_dir, "players.csv")
    ]
    _insert(
        connection,
        "players",
        ("id", "name", "family_name", "given_name", "title", "fide_id"),
        rows,
    )


def _load_tournaments(connection: sqlite3.Connection, csv_dir: Path) -> None:
    rows = [
        (
            _required(r.get("id"), "tournaments.id"),
            _required(r.get("name"), "tournaments.name"),
            _clean(r.get("description")) or "",
            _bool(r.get("is_sample")),
        )
        for r in _read(csv_dir, "tournaments.csv")
    ]
    _insert(
        connection,
        "tournaments",
        ("id", "name", "description", "is_sample"),
        rows,
    )


def _load_tournament_editions(connection: sqlite3.Connection, csv_dir: Path) -> None:
    columns = (
        "id",
        "tournament_id",
        "sequence",
        "name",
        "description",
        "format",
        "status",
        "max_entries",
        "best_of",
        "scoring_rule",
        "third_place_playoff",
        "created_at",
        "updated_at",
        "start_date",
        "end_date",
        "is_sample",
        "year",
        "venue",
    )
    rows = [
        (
            _required(r.get("id"), "tournament_editions.id"),
            _required(r.get("tournament_id"), "tournament_editions.tournament_id"),
            _required_int(r.get("sequence"), "tournament_editions.sequence"),
            _required(r.get("name"), "tournament_editions.name"),
            _clean(r.get("description")) or "",
            _required(r.get("format"), "tournament_editions.format"),
            _required(r.get("status"), "tournament_editions.status"),
            _required_int(r.get("max_entries"), "tournament_editions.max_entries"),
            _int(r.get("best_of")),
            _clean(r.get("scoring_rule")),
            _bool(r.get("third_place_playoff")),
            _required_int(r.get("created_at"), "tournament_editions.created_at"),
            _required_int(r.get("updated_at"), "tournament_editions.updated_at"),
            _int(r.get("start_date")),
            _int(r.get("end_date")),
            _bool(r.get("is_sample")),
            _int(r.get("year")),
            _clean(r.get("venue")),
        )
        for r in _read(csv_dir, "tournament_editions.csv")
    ]
    _insert(connection, "tournament_editions", columns, rows)


def _load_tournament_tiebreakers(connection: sqlite3.Connection, csv_dir: Path) -> None:
    rows = [
        (
            _required(
                r.get("tournament_edition_id"),
                "tournament_tiebreakers.tournament_edition_id",
            ),
            _required_int(r.get("position"), "tournament_tiebreakers.position"),
            _required(r.get("tiebreaker"), "tournament_tiebreakers.tiebreaker"),
        )
        for r in _read(csv_dir, "tournament_tiebreakers.csv")
    ]
    _insert(
        connection,
        "tournament_tiebreakers",
        ("tournament_edition_id", "position", "tiebreaker"),
        rows,
    )


def _load_groups(connection: sqlite3.Connection, csv_dir: Path) -> None:
    rows = [
        (
            _required(r.get("id"), "groups.id"),
            _required(r.get("tournament_edition_id"), "groups.tournament_edition_id"),
            _required(r.get("name"), "groups.name"),
        )
        for r in _read(csv_dir, "groups.csv")
    ]
    _insert(connection, "groups", ("id", "tournament_edition_id", "name"), rows)


def _load_participants(connection: sqlite3.Connection, csv_dir: Path) -> None:
    columns = (
        "id",
        "tournament_edition_id",
        "player_id",
        "seed",
        "rating",
        "federation_code",
        "group_id",
    )
    rows = [
        (
            _required(r.get("id"), "participants.id"),
            _required(
                r.get("tournament_edition_id"),
                "participants.tournament_edition_id",
            ),
            _required(r.get("player_id"), "participants.player_id"),
            _int(r.get("seed")),
            _int(r.get("rating")),
            _clean(r.get("federation_code")),
            _clean(r.get("group_id")),
        )
        for r in _read(csv_dir, "participants.csv")
    ]
    _insert(connection, "participants", columns, rows)


def _load_matches(connection: sqlite3.Connection, csv_dir: Path) -> None:
    columns = (
        "id",
        "tournament_edition_id",
        "round",
        "bracket",
        "slot_index",
        "participant1_id",
        "participant2_id",
        "participant1_score",
        "participant2_score",
        "winner_id",
        "status",
        "scheduled_at",
        "venue",
        "is_third_place_match",
    )
    rows = [
        (
            _required(r.get("id"), "matches.id"),
            _required(r.get("tournament_edition_id"), "matches.tournament_edition_id"),
            _required_int(r.get("round"), "matches.round"),
            _clean(r.get("bracket")),
            _int(r.get("slot_index")),
            _clean(r.get("participant1_id")),
            _clean(r.get("participant2_id")),
            _float(r.get("participant1_score")),
            _float(r.get("participant2_score")),
            _clean(r.get("winner_id")),
            _required(r.get("status"), "matches.status"),
            _int(r.get("scheduled_at")),
            _clean(r.get("venue")),
            _bool(r.get("is_third_place_match")),
        )
        for r in _read(csv_dir, "matches.csv")
    ]
    _insert(connection, "matches", columns, rows)


def _load_games(connection: sqlite3.Connection, csv_dir: Path) -> None:
    rows = [
        (
            _required(r.get("match_id"), "games.match_id"),
            _required_int(r.get("game_index"), "games.game_index"),
            _required_int(r.get("p1_score"), "games.p1_score"),
            _required_int(r.get("p2_score"), "games.p2_score"),
        )
        for r in _read(csv_dir, "games.csv")
    ]
    _insert(
        connection,
        "games",
        ("match_id", "game_index", "p1_score", "p2_score"),
        rows,
    )


# --- validation ----------------------------------------------------------


def _validate(connection: sqlite3.Connection) -> None:
    foreign_key_errors = connection.execute("PRAGMA foreign_key_check").fetchall()
    if foreign_key_errors:
        raise ValueError(f"foreign key violations: {foreign_key_errors!r}")

    over_capacity = connection.execute(
        """
        SELECT e.id, e.max_entries, COUNT(p.id) AS players
        FROM tournament_editions e
        LEFT JOIN participants p ON p.tournament_edition_id = e.id
        GROUP BY e.id
        HAVING players > e.max_entries
        """
    ).fetchall()
    if over_capacity:
        raise ValueError(f"tournament editions over capacity: {over_capacity!r}")

    # Cross-edition references: a participant's group, and a match's players
    # and winner, must belong to the same edition as the row itself.
    bad_group_editions = connection.execute(
        """
        SELECT p.id
        FROM participants p
        JOIN groups g ON g.id = p.group_id
        WHERE p.tournament_edition_id <> g.tournament_edition_id
        """
    ).fetchall()
    if bad_group_editions:
        raise ValueError(
            f"participants in another edition's group: {bad_group_editions!r}"
        )

    bad_match_editions = connection.execute(
        """
        SELECT m.id
        FROM matches m
        WHERE EXISTS (
          SELECT 1 FROM participants p
          WHERE p.id IN (m.participant1_id, m.participant2_id, m.winner_id)
            AND p.tournament_edition_id <> m.tournament_edition_id
        )
        """
    ).fetchall()
    if bad_match_editions:
        raise ValueError(
            f"matches using another edition's participants: {bad_match_editions!r}"
        )

    self_paired = connection.execute(
        """
        SELECT id FROM matches
        WHERE participant1_id IS NOT NULL
          AND participant1_id = participant2_id
        """
    ).fetchall()
    if self_paired:
        raise ValueError(f"matches pairing a participant with itself: {self_paired!r}")

    duplicate_pairings = connection.execute(
        """
        SELECT tournament_edition_id, round, participant1_id, participant2_id
        FROM matches
        WHERE participant1_id IS NOT NULL AND participant2_id IS NOT NULL
        GROUP BY 1, 2, 3, 4
        HAVING COUNT(*) > 1
        """
    ).fetchall()
    if duplicate_pairings:
        raise ValueError(f"duplicate pairings within a round: {duplicate_pairings!r}")

    # Temporal consistency and year/start-date agreement.
    for row in connection.execute(
        "SELECT id, year, start_date, created_at, updated_at FROM tournament_editions"
    ):
        if row["start_date"] is None:
            continue
        expected_year = datetime.fromtimestamp(row["start_date"] / 1000, tz=UTC).year
        if row["year"] != expected_year:
            raise ValueError(
                f"{row['id']}: year {row['year']} does not match start_date year "
                f"{expected_year}"
            )
        if row["created_at"] > row["start_date"]:
            raise ValueError(f"{row['id']}: created_at is after start_date")


# --- public entry point --------------------------------------------------


def port(csv_dir: Path | str, db_path: Path | str, *, reset: bool = False) -> PortStats:
    """Rebuild ``db_path`` from the CSV files in ``csv_dir``.

    The operation is idempotent: existing rows are cleared inside a single
    transaction before reloading. Pass ``reset=True`` to delete the database
    file first (useful after schema changes).
    """

    source = Path(csv_dir)
    destination = Path(db_path)

    if not source.is_dir():
        raise FileNotFoundError(f"CSV directory not found: {source}")

    missing = [name for name in CSV_FILES if not (source / name).is_file()]
    if missing:
        raise FileNotFoundError(f"missing CSV files in {source}: {', '.join(missing)}")

    if reset and destination.exists():
        destination.unlink()

    connection = connect(destination)
    try:
        ensure_schema_version(connection)
        create_schema(connection)
        with connection:
            for table in reversed(TABLE_ORDER):
                connection.execute(f"DELETE FROM {table}")
            _load_federations(connection, source)
            _load_players(connection, source)
            _load_tournaments(connection, source)
            _load_tournament_editions(connection, source)
            _load_tournament_tiebreakers(connection, source)
            _load_groups(connection, source)
            _load_participants(connection, source)
            _load_matches(connection, source)
            _load_games(connection, source)
            _validate(connection)

        counts = {
            table: connection.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
            for table in TABLE_ORDER
        }
    finally:
        connection.close()

    return PortStats(counts)
