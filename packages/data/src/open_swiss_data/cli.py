"""Command line entry point for the CSV → SQLite port."""

from __future__ import annotations

import argparse
from pathlib import Path

from .port import port


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="open-swiss-db",
        description="Build the relational SQLite seed database from the CSV files.",
    )
    parser.add_argument(
        "--csv-dir",
        type=Path,
        default=Path("csv"),
        help=(
            "directory containing federations/players/tournaments/"
            "tournament_editions/participants/matches/groups CSV files"
        ),
    )
    parser.add_argument(
        "--db",
        type=Path,
        default=Path("build/open-swiss-manager.db"),
        help="SQLite database file to write",
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="delete the database file before rebuilding",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    stats = port(args.csv_dir, args.db, reset=args.reset)
    print(f"Ported {args.csv_dir} -> {args.db}")
    print(stats)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
