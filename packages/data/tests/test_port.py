import csv
import re
import sqlite3
from pathlib import Path

import pytest

from open_swiss_data import port
from open_swiss_data.port import (
    CSV_FILES,
    SCHEMA_PATH,
    SCHEMA_VERSION,
    TABLE_ORDER,
    connect,
    create_schema,
)

CSV_DIR = Path(__file__).resolve().parents[1] / "csv"
PACKAGE_DIR = CSV_DIR.parent


def csv_count(name: str) -> int:
    with (CSV_DIR / name).open(newline="", encoding="utf-8") as handle:
        return sum(1 for _ in csv.DictReader(handle))


@pytest.fixture()
def db(tmp_path: Path) -> Path:
    path = tmp_path / "seed.db"
    port(CSV_DIR, path, reset=True)
    return path


def test_port_reports_rows_for_every_table(db: Path) -> None:
    stats = port(CSV_DIR, db)
    for name in CSV_FILES:
        table = Path(name).stem
        assert stats.tables[table] == csv_count(name), table
    assert stats.tables["federations"] > 0
    assert stats.tables["players"] > 0
    assert stats.tables["tournament_editions"] > 0
    assert stats.tables["participants"] > 0
    assert stats.tables["matches"] > 0


def test_csv_files_mirror_tables() -> None:
    assert {Path(name).stem for name in CSV_FILES} == set(TABLE_ORDER)


def test_csv_headers_match_table_columns(db: Path) -> None:
    connection = connect(db)
    try:
        for name in CSV_FILES:
            table = Path(name).stem
            with (CSV_DIR / name).open(newline="", encoding="utf-8") as handle:
                header = next(csv.reader(handle))
            columns = [
                row["name"] for row in connection.execute(f"PRAGMA table_info({table})")
            ]
            assert header == columns, table
    finally:
        connection.close()


def test_foreign_keys_are_enforced(db: Path) -> None:
    connection = connect(db)
    try:
        violations = connection.execute("PRAGMA foreign_key_check").fetchall()
    finally:
        connection.close()
    assert violations == []


def test_players_are_unique_and_participants_reference_them(db: Path) -> None:
    connection = connect(db)
    try:
        players = connection.execute("SELECT id, name FROM players").fetchall()
        duplicates = connection.execute(
            """
            SELECT tournament_edition_id, player_id, COUNT(*) AS entries
            FROM participants
            GROUP BY tournament_edition_id, player_id
            HAVING entries > 1
            """
        ).fetchall()
        orphaned = connection.execute(
            """
            SELECT COUNT(*)
            FROM participants p
            LEFT JOIN players pl ON pl.id = p.player_id
            WHERE pl.id IS NULL
            """
        ).fetchone()[0]
        entries = connection.execute("SELECT COUNT(*) FROM participants").fetchone()[0]
    finally:
        connection.close()

    ids = [row["id"] for row in players]
    assert len(ids) == len(set(ids)) == csv_count("players.csv")
    assert duplicates == []
    assert orphaned == 0
    assert entries == csv_count("participants.csv")


def test_participant_ids_do_not_collide_with_edition_ids(db: Path) -> None:
    connection = connect(db)
    try:
        collisions = connection.execute(
            """
            SELECT id FROM participants
            WHERE id IN (SELECT id FROM tournament_editions)
            """
        ).fetchall()
    finally:
        connection.close()
    assert collisions == []


def test_every_match_belongs_to_its_tournament(db: Path) -> None:
    connection = connect(db)
    try:
        bad_status = connection.execute(
            """
            SELECT COUNT(*)
            FROM matches m
            WHERE m.round < 1 OR m.status NOT IN (
              'scheduled', 'in-progress', 'completed', 'postponed', 'walkover'
            )
            """
        ).fetchone()[0]
        cross_edition = connection.execute(
            """
            SELECT COUNT(*)
            FROM matches m
            WHERE EXISTS (
              SELECT 1 FROM participants p
              WHERE p.id IN (m.participant1_id, m.participant2_id, m.winner_id)
                AND p.tournament_edition_id <> m.tournament_edition_id
            )
            """
        ).fetchone()[0]
        self_paired = connection.execute(
            """
            SELECT COUNT(*) FROM matches
            WHERE participant1_id IS NOT NULL
              AND participant1_id = participant2_id
            """
        ).fetchone()[0]
        duplicate_pairings = connection.execute(
            """
            SELECT COUNT(*) FROM (
              SELECT tournament_edition_id, round, participant1_id, participant2_id
              FROM matches
              WHERE participant1_id IS NOT NULL AND participant2_id IS NOT NULL
              GROUP BY 1, 2, 3, 4
              HAVING COUNT(*) > 1
            )
            """
        ).fetchone()[0]
    finally:
        connection.close()
    assert bad_status == 0
    assert cross_edition == 0
    assert self_paired == 0
    assert duplicate_pairings == 0


def test_group_membership_is_stored_on_participants(db: Path) -> None:
    connection = connect(db)
    try:
        groups = connection.execute(
            """
            SELECT g.id, g.name, COUNT(p.id) AS members
            FROM groups g
            LEFT JOIN participants p ON p.group_id = g.id
            GROUP BY g.id
            ORDER BY g.id
            """
        ).fetchall()
        ungrouped = connection.execute(
            """
            SELECT COUNT(*)
            FROM participants p
            JOIN tournament_editions e ON e.id = p.tournament_edition_id
            WHERE e.format = 'group-stage' AND p.group_id IS NULL
            """
        ).fetchone()[0]
        cross_edition = connection.execute(
            """
            SELECT COUNT(*)
            FROM participants p
            JOIN groups g ON g.id = p.group_id
            WHERE p.tournament_edition_id <> g.tournament_edition_id
            """
        ).fetchone()[0]
    finally:
        connection.close()

    assert len(groups) == csv_count("groups.csv")
    assert all(row["members"] > 0 for row in groups)
    assert ungrouped == 0
    assert cross_edition == 0


def test_federation_can_vary_per_entry(db: Path) -> None:
    connection = connect(db)
    try:
        federations = {
            row["federation_code"]
            for row in connection.execute(
                "SELECT federation_code FROM participants WHERE player_id = ?",
                ("pl-esipenko-andrey",),
            )
        }
    finally:
        connection.close()
    assert federations == {"RUS", "FID"}


def test_tournament_year_and_venue_are_loaded(db: Path) -> None:
    connection = connect(db)
    try:
        rows = connection.execute(
            "SELECT id, year, venue, start_date FROM tournament_editions ORDER BY id"
        ).fetchall()
        gs = connection.execute(
            "SELECT year, venue FROM tournament_editions WHERE id = 'gs-001'"
        ).fetchone()
    finally:
        connection.close()

    assert len(rows) == csv_count("tournament_editions.csv")
    assert all(row["year"] is not None for row in rows)
    assert all(1850 <= row["year"] <= 2100 for row in rows)
    assert all(row["venue"] for row in rows)
    assert all(row["start_date"] is not None for row in rows)
    assert gs["year"] == 2025 and gs["venue"] == "Oslo, Norway"


def test_edition_years_are_unique_per_series_and_sequence(db: Path) -> None:
    connection = connect(db)
    try:
        duplicates = connection.execute(
            """
            SELECT tournament_id, year, sequence, COUNT(*) AS n
            FROM tournament_editions
            GROUP BY 1, 2, 3
            HAVING n > 1
            """
        ).fetchall()
    finally:
        connection.close()
    assert duplicates == []


def test_no_tournament_exceeds_capacity(db: Path) -> None:
    connection = connect(db)
    try:
        over = connection.execute(
            """
            SELECT e.id, e.max_entries, COUNT(p.id) AS players
            FROM tournament_editions e
            LEFT JOIN participants p ON p.tournament_edition_id = e.id
            GROUP BY e.id
            HAVING players > e.max_entries
            """
        ).fetchall()
    finally:
        connection.close()
    assert over == []


def test_port_is_idempotent(db: Path) -> None:
    first = port(CSV_DIR, db)
    second = port(CSV_DIR, db)
    assert first.tables == second.tables


def test_schema_creation_is_idempotent(tmp_path: Path) -> None:
    connection = connect(tmp_path / "empty.db")
    try:
        create_schema(connection)
        create_schema(connection)
        tables = {
            row[0]
            for row in connection.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table'"
            )
        }
        version = connection.execute("PRAGMA user_version").fetchone()[0]
    finally:
        connection.close()
    assert {
        "players",
        "tournaments",
        "tournament_editions",
        "groups",
        "participants",
        "matches",
    } <= tables
    assert version == SCHEMA_VERSION


def test_port_rejects_outdated_schema(tmp_path: Path) -> None:
    path = tmp_path / "old.db"
    connection = sqlite3.connect(path)
    try:
        connection.execute("PRAGMA user_version = 1")
        connection.commit()
    finally:
        connection.close()

    with pytest.raises(RuntimeError, match="schema version"):
        port(CSV_DIR, path)


def test_same_edition_trigger_rejects_cross_edition_group(db: Path) -> None:
    connection = connect(db)
    try:
        with pytest.raises(sqlite3.IntegrityError, match="another edition"):
            connection.execute(
                """
                UPDATE participants SET group_id = 'gs-g1'
                WHERE id = (
                  SELECT id FROM participants
                  WHERE tournament_edition_id = 'se-001' LIMIT 1
                )
                """
            )
    finally:
        connection.close()


def test_same_edition_trigger_rejects_cross_edition_match(db: Path) -> None:
    connection = connect(db)
    try:
        outsider = connection.execute(
            "SELECT id FROM participants WHERE tournament_edition_id = 'sw-001' LIMIT 1"
        ).fetchone()[0]
        with pytest.raises(sqlite3.IntegrityError, match="another edition"):
            connection.execute(
                """
                UPDATE matches SET participant1_id = ?
                WHERE id = (
                  SELECT id FROM matches
                  WHERE tournament_edition_id = 'se-001' LIMIT 1
                )
                """,
                (outsider,),
            )
    finally:
        connection.close()


def test_docs_are_in_sync_with_schema() -> None:
    """Keep schema.dbml and the relationship diagram from drifting."""
    sql = SCHEMA_PATH.read_text(encoding="utf-8")
    tables = dict(
        re.findall(
            r"CREATE TABLE IF NOT EXISTS\s+(\w+)\s*\((.*?)\n\);",
            sql,
            re.S,
        )
    )
    dbml = (PACKAGE_DIR / "schema.dbml").read_text(encoding="utf-8")
    relationships = (PACKAGE_DIR / "docs" / "relationships.md").read_text(
        encoding="utf-8"
    )

    dbml_tables = set(re.findall(r"^Table\s+(\w+)\s*\{", dbml, re.M))
    mermaid_tables = {
        name.lower()
        for name in re.findall(r"^\s{2}([A-Z][A-Z_]+)\s*\{", relationships, re.M)
    }

    assert set(tables) == dbml_tables
    assert set(tables) == mermaid_tables

    for table, body in tables.items():
        block = re.search(rf"^Table\s+{table}\s*\{{(.*?)^\}}", dbml, re.S | re.M)
        assert block is not None, table
        for column in re.findall(r"^\s{2}([a-z_][a-z0-9_]*)\s+\w+", body, re.M):
            assert re.search(rf"\b{column}\b", block.group(1)), f"{table}.{column}"
