use crate::pairing;
use crate::schedule::{self, Ctx, ScheduleOpts};
use crate::tiebreak;
use crate::types::{Color, Format, GameRecord, Pairing, Player, Standing, TournamentPlayer};
use anyhow::{bail, Context, Result};
use rusqlite::{params, Connection};

pub struct Store {
    conn: Connection,
}

/// (id, name, format, rounds, current_round)
pub type TournamentInfo = (i64, String, Format, u32, u32);

/// (white name, black name or None for bye, result or None if pending)
pub type RoundRow = (String, Option<String>, Option<String>);

/// Stored pairing options for schedule-driven formats.
#[derive(Clone, Copy)]
struct Opts {
    groups: usize,
    third_place: bool,
    legs: u32,
}

fn ensure_column(conn: &Connection, table: &str, col: &str, ddl: &str) -> Result<()> {
    let mut st = conn.prepare(&format!("PRAGMA table_info({})", table))?;
    let cols: Vec<String> = st
        .query_map([], |r| r.get::<_, String>(1))?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    if !cols.iter().any(|c| c == col) {
        conn.execute(&format!("ALTER TABLE {} ADD COLUMN {}", table, ddl), [])?;
    }
    Ok(())
}

/// Points a side scores from a stored result string.
/// '1-0' white wins, '0-1' black wins, '1/2-1/2' draw; NULL = pending.
fn points_for(result: &Option<String>, white_side: bool) -> Option<f64> {
    match result.as_deref() {
        Some("1-0") => Some(if white_side { 1.0 } else { 0.0 }),
        Some("0-1") => Some(if white_side { 0.0 } else { 1.0 }),
        Some("1/2-1/2") => Some(0.5),
        _ => None,
    }
}

/// Formats where every match must produce a winner (no draws).
fn decisive_only(f: Format) -> bool {
    matches!(
        f,
        Format::SingleElimination | Format::DoubleElimination | Format::GroupStage
    )
}

impl Store {
    pub fn open(path: &str) -> Result<Self> {
        let conn = Connection::open(path).with_context(|| format!("open {}", path))?;
        conn.execute_batch(
            "PRAGMA journal_mode=WAL;
             CREATE TABLE IF NOT EXISTS tournaments(
               id INTEGER PRIMARY KEY, name TEXT NOT NULL, format TEXT NOT NULL,
               rounds INTEGER NOT NULL, current_round INTEGER NOT NULL DEFAULT 0,
               groups_n INTEGER NOT NULL DEFAULT 4,
               third_place INTEGER NOT NULL DEFAULT 0,
               legs INTEGER NOT NULL DEFAULT 2,
               created_at TEXT NOT NULL DEFAULT (datetime('now')));
             CREATE TABLE IF NOT EXISTS players(
               id INTEGER PRIMARY KEY, tournament_id INTEGER NOT NULL,
               name TEXT NOT NULL, title TEXT, rating INTEGER, fide_id INTEGER,
               seed INTEGER, grp TEXT,
               UNIQUE(tournament_id, name));
             CREATE TABLE IF NOT EXISTS games(
               id INTEGER PRIMARY KEY, tournament_id INTEGER NOT NULL,
               round INTEGER NOT NULL, white_id INTEGER NOT NULL,
               black_id INTEGER, result TEXT,
               bracket TEXT, grp TEXT,
               UNIQUE(tournament_id, round, white_id));",
        )?;
        // v1 → v2 migration for existing databases
        ensure_column(&conn, "players", "seed", "seed INTEGER")?;
        ensure_column(&conn, "players", "grp", "grp TEXT")?;
        ensure_column(&conn, "games", "bracket", "bracket TEXT")?;
        ensure_column(&conn, "games", "grp", "grp TEXT")?;
        ensure_column(
            &conn,
            "tournaments",
            "groups_n",
            "groups_n INTEGER NOT NULL DEFAULT 4",
        )?;
        ensure_column(
            &conn,
            "tournaments",
            "third_place",
            "third_place INTEGER NOT NULL DEFAULT 0",
        )?;
        ensure_column(
            &conn,
            "tournaments",
            "legs",
            "legs INTEGER NOT NULL DEFAULT 2",
        )?;
        Ok(Self { conn })
    }

    #[allow(clippy::too_many_arguments)]
    pub fn create_tournament(
        &self,
        name: &str,
        format: Format,
        rounds: u32,
        groups: usize,
        third_place: bool,
        legs: u32,
    ) -> Result<i64> {
        self.conn.execute(
            "INSERT INTO tournaments(name, format, rounds, groups_n, third_place, legs) VALUES(?1,?2,?3,?4,?5,?6)",
            params![name, format.as_str(), rounds as i64, groups as i64, third_place as i64, legs as i64],
        )?;
        Ok(self.conn.last_insert_rowid())
    }

    pub fn tournaments(&self) -> Result<Vec<TournamentInfo>> {
        let mut st = self.conn.prepare(
            "SELECT id, name, format, rounds, current_round FROM tournaments ORDER BY id",
        )?;
        let rows = st.query_map([], |r| {
            Ok((
                r.get(0)?,
                r.get(1)?,
                Format::parse(&r.get::<_, String>(2)?).unwrap_or(Format::Swiss),
                r.get::<_, i64>(3)? as u32,
                r.get::<_, i64>(4)? as u32,
            ))
        })?;
        Ok(rows.collect::<rusqlite::Result<Vec<_>>>()?)
    }

    pub fn tournament(&self, tid: i64) -> Result<(String, Format, u32, u32)> {
        self.conn
            .query_row(
                "SELECT name, format, rounds, current_round FROM tournaments WHERE id=?1",
                params![tid],
                |r| {
                    Ok((
                        r.get(0)?,
                        Format::parse(&r.get::<_, String>(1)?).unwrap_or(Format::Swiss),
                        r.get::<_, i64>(2)? as u32,
                        r.get::<_, i64>(3)? as u32,
                    ))
                },
            )
            .with_context(|| format!("tournament {} not found", tid))
    }

    fn opts(&self, tid: i64) -> Result<Opts> {
        self.conn
            .query_row(
                "SELECT groups_n, third_place, legs FROM tournaments WHERE id=?1",
                params![tid],
                |r| {
                    Ok(Opts {
                        groups: r.get::<_, i64>(0)? as usize,
                        third_place: r.get::<_, i64>(1)? != 0,
                        legs: r.get::<_, i64>(2)? as u32,
                    })
                },
            )
            .with_context(|| format!("tournament {} not found", tid))
    }

    fn set_round(&self, tid: i64, round: u32) -> Result<()> {
        self.conn.execute(
            "UPDATE tournaments SET current_round=?2 WHERE id=?1",
            params![tid, round as i64],
        )?;
        Ok(())
    }

    #[allow(clippy::too_many_arguments)]
    pub fn add_player(
        &self,
        tid: i64,
        name: &str,
        title: Option<&str>,
        rating: Option<i64>,
        fide_id: Option<i64>,
        seed: Option<i64>,
        group: Option<&str>,
    ) -> Result<i64> {
        self.conn.execute(
            "INSERT INTO players(tournament_id, name, title, rating, fide_id, seed, grp) VALUES(?1,?2,?3,?4,?5,?6,?7)",
            params![tid, name, title, rating, fide_id, seed, group],
        )?;
        Ok(self.conn.last_insert_rowid())
    }

    pub fn players(&self, tid: i64) -> Result<Vec<Player>> {
        let mut st = self.conn.prepare(
            "SELECT id, name, title, rating, fide_id, seed, grp FROM players WHERE tournament_id=?1 ORDER BY id",
        )?;
        let rows = st.query_map(params![tid], |r| {
            Ok(Player {
                id: r.get(0)?,
                name: r.get(1)?,
                title: r.get(2)?,
                rating: r.get(3)?,
                fide_id: r.get(4)?,
                seed: r.get(5)?,
                group: r.get(6)?,
            })
        })?;
        Ok(rows.collect::<rusqlite::Result<Vec<_>>>()?)
    }

    /// Players with points and per-player game history.
    pub fn tournament_players(&self, tid: i64) -> Result<Vec<TournamentPlayer>> {
        let players = self.players(tid)?;
        // (round, white_id, black_id, result)
        let mut st = self.conn.prepare(
            "SELECT round, white_id, black_id, result FROM games WHERE tournament_id=?1 ORDER BY round, id",
        )?;
        let rows: Vec<(u32, i64, Option<i64>, Option<String>)> = st
            .query_map(params![tid], |r| {
                Ok((r.get::<_, i64>(0)? as u32, r.get(1)?, r.get(2)?, r.get(3)?))
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;

        let names: std::collections::HashMap<i64, String> =
            players.iter().map(|p| (p.id, p.name.clone())).collect();
        let mut out: Vec<TournamentPlayer> = players
            .into_iter()
            .map(|p| TournamentPlayer {
                player: p,
                points: 0.0,
                games: Vec::new(),
            })
            .collect();
        let idx: std::collections::HashMap<i64, usize> = out
            .iter()
            .enumerate()
            .map(|(i, p)| (p.player.id, i))
            .collect();

        for (round, w, b, result) in rows {
            if let Some(&wi) = idx.get(&w) {
                let tp = &mut out[wi];
                match b {
                    // bye: 1 point, phantom opponent -1
                    None => {
                        tp.points += 1.0;
                        tp.games.push(GameRecord {
                            round,
                            opponent_id: -1,
                            opponent_name: "BYE".into(),
                            color: Color::White,
                            points: 1.0,
                        });
                    }
                    Some(bid) => {
                        if let Some(res) = points_for(&result, true) {
                            tp.points += res;
                            tp.games.push(GameRecord {
                                round,
                                opponent_id: bid,
                                opponent_name: names.get(&bid).cloned().unwrap_or_default(),
                                color: Color::White,
                                points: res,
                            });
                        }
                    }
                }
            }
            if let Some(bid) = b {
                if let Some(&bi) = idx.get(&bid) {
                    let tp = &mut out[bi];
                    if let Some(res) = points_for(&result, false) {
                        tp.points += res;
                        tp.games.push(GameRecord {
                            round,
                            opponent_id: w,
                            opponent_name: names.get(&w).cloned().unwrap_or_default(),
                            color: Color::Black,
                            points: res,
                        });
                    }
                }
            }
        }
        Ok(out)
    }

    /// Insert one game row.
    #[allow(clippy::too_many_arguments)]
    fn insert_game(
        &self,
        tid: i64,
        round: u32,
        white: Option<i64>,
        black: Option<i64>,
        result: Option<&str>,
        bracket: Option<&str>,
        grp: Option<&str>,
    ) -> Result<()> {
        // games.white_id is NOT NULL in v1 schema; byes use white_id with
        // black NULL. For TBD slots (shouldn't happen post-resolution)
        // skip the row.
        let Some(w) = white else { return Ok(()) };
        self.conn.execute(
            "INSERT INTO games(tournament_id, round, white_id, black_id, result, bracket, grp) VALUES(?1,?2,?3,?4,?5,?6,?7)",
            params![tid, round as i64, w, black, result, bracket, grp],
        )?;
        Ok(())
    }

    /// Generate and store pairings for `round`, then advance current_round.
    pub fn pair_round(&self, tid: i64, round: u32) -> Result<Vec<Pairing>> {
        let (_, format, _rounds, current) = self.tournament(tid)?;
        if round != current + 1 {
            bail!("round {} is not next (current: {})", round, current);
        }
        let players = self.tournament_players(tid)?;
        if players.len() < 2 {
            bail!("need at least 2 players");
        }
        let existing: i64 = self.conn.query_row(
            "SELECT COUNT(*) FROM games WHERE tournament_id=?1 AND round=?2",
            params![tid, round as i64],
            |r| r.get(0),
        )?;
        if existing > 0 {
            bail!("round {} already paired", round);
        }

        if format == Format::Swiss {
            return self.pair_swiss(tid, round, &players);
        }
        self.pair_scheduled(tid, round, format, &players)
    }

    fn pair_swiss(
        &self,
        tid: i64,
        round: u32,
        players: &[TournamentPlayer],
    ) -> Result<Vec<Pairing>> {
        let (_, _, rounds, _) = self.tournament(tid)?;
        if round > rounds {
            bail!("tournament already finished ({} rounds)", rounds);
        }
        let pairs = pairing::pair_round(players, round);
        for p in &pairs {
            let result = if p.bye { Some("1-0") } else { None };
            self.insert_game(tid, round, p.white_id, p.black_id, result, None, None)?;
        }
        self.set_round(tid, round)?;
        Ok(pairs)
    }

    /// Schedule-driven formats: regenerate the plan, resolve slots against
    /// completed games, insert the requested round.
    fn pair_scheduled(
        &self,
        tid: i64,
        round: u32,
        format: Format,
        players: &[TournamentPlayer],
    ) -> Result<Vec<Pairing>> {
        let o = self.opts(tid)?;
        let sopts = ScheduleOpts {
            rounds: 0,
            groups: o.groups,
            third_place: o.third_place,
            legs: o.legs,
            current_round: round - 1,
        };
        let sched = schedule::schedule(format, players, &sopts);
        let Some(pr) = sched.rounds.iter().find(|r| r.round == round) else {
            bail!("round {} does not exist for this format", round);
        };
        let ctx = Ctx {
            players,
            sched: &sched,
        };
        let mut out = Vec::new();
        for pair in &pr.pairs {
            let w = ctx.resolve(&pair.white);
            let b = pair.black.as_ref().and_then(|s| ctx.resolve(s));
            if pair.bye {
                // RR bye: record as an automatic win (chess convention)
                if let Some(wi) = w {
                    let wid = players[wi].player.id;
                    self.insert_game(
                        tid,
                        round,
                        Some(wid),
                        None,
                        Some("1-0"),
                        None,
                        pair.group.as_deref(),
                    )?;
                    out.push(Pairing {
                        round,
                        white_id: Some(wid),
                        black_id: None,
                        bye: true,
                        bracket: pr.bracket,
                        group: pair.group.clone(),
                    });
                }
                continue;
            }
            let (Some(wi), Some(bi)) = (w, b) else {
                bail!(
                    "round {} has unresolved pairings — complete earlier rounds first",
                    round
                );
            };
            let (wid, bid) = (players[wi].player.id, players[bi].player.id);
            let bracket = pr.bracket.map(|b| match b {
                crate::types::Bracket::Winners => "winners",
                crate::types::Bracket::Losers => "losers",
                crate::types::Bracket::Final => "final",
            });
            self.insert_game(
                tid,
                round,
                Some(wid),
                Some(bid),
                None,
                bracket,
                pair.group.as_deref(),
            )?;
            out.push(Pairing {
                round,
                white_id: Some(wid),
                black_id: Some(bid),
                bye: false,
                bracket: pr.bracket,
                group: pair.group.clone(),
            });
        }
        self.set_round(tid, round)?;
        Ok(out)
    }

    /// Record a result for a pairing in `round`. score: 1 | 0.5 | 0 from White's perspective.
    pub fn record_result(
        &self,
        tid: i64,
        round: u32,
        white: &str,
        black: &str,
        score: f64,
    ) -> Result<()> {
        let (_, format, _, _) = self.tournament(tid)?;
        if decisive_only(format) && score == 0.5 {
            bail!(
                "{} requires a winner — draws are not allowed",
                format.as_str()
            );
        }
        let result = match score {
            1.0 => "1-0",
            0.0 => "0-1",
            _ => "1/2-1/2",
        };
        let names: Vec<(i64, String)> = self
            .players(tid)?
            .into_iter()
            .map(|p| (p.id, p.name))
            .collect();
        let wid = names
            .iter()
            .find(|(_, n)| n.eq_ignore_ascii_case(white))
            .map(|(i, _)| *i);
        let bid = names
            .iter()
            .find(|(_, n)| n.eq_ignore_ascii_case(black))
            .map(|(i, _)| *i);
        let (wid, bid) = match (wid, bid) {
            (Some(w), Some(b)) => (w, b),
            _ => bail!("player not found (white={:?} black={:?})", white, black),
        };
        let n = self.conn.execute(
            "UPDATE games SET result=?4 WHERE tournament_id=?1 AND round=?2 AND white_id=?3 AND black_id=?5",
            params![tid, round as i64, wid, result, bid],
        )?;
        if n == 0 {
            bail!("no pairing for {} vs {} in round {}", white, black, round);
        }
        Ok(())
    }

    /// Pairings of a round with names resolved.
    pub fn round_pairings(&self, tid: i64, round: u32) -> Result<Vec<RoundRow>> {
        let names: std::collections::HashMap<i64, String> = self
            .players(tid)?
            .into_iter()
            .map(|p| (p.id, p.name))
            .collect();
        let mut st = self.conn.prepare(
            "SELECT white_id, black_id, result FROM games WHERE tournament_id=?1 AND round=?2 ORDER BY id",
        )?;
        let rows = st.query_map(params![tid, round as i64], |r| {
            Ok((
                r.get::<_, i64>(0)?,
                r.get::<_, Option<i64>>(1)?,
                r.get::<_, Option<String>>(2)?,
            ))
        })?;
        let mut out = Vec::new();
        for row in rows {
            let (w, b, res) = row?;
            out.push((
                names.get(&w).cloned().unwrap_or_default(),
                b.and_then(|id| names.get(&id).cloned()),
                res,
            ));
        }
        Ok(out)
    }

    /// Full schedule plan for wasm/JSON consumers.
    pub fn schedule_json(&self, tid: i64) -> Result<serde_json::Value> {
        let (_, format, _, current) = self.tournament(tid)?;
        let players = self.tournament_players(tid)?;
        let o = self.opts(tid)?;
        let sopts = ScheduleOpts {
            rounds: self.tournament(tid)?.2,
            groups: o.groups,
            third_place: o.third_place,
            legs: o.legs,
            current_round: current,
        };
        Ok(serde_json::to_value(schedule::schedule(
            format, &players, &sopts,
        ))?)
    }

    pub fn standings(&self, tid: i64) -> Result<Vec<Standing>> {
        let players = self.tournament_players(tid)?;
        let out: Vec<Standing> = players
            .iter()
            .map(|p| Standing {
                player: p.player.clone(),
                points: p.points,
                buchholz: tiebreak::buchholz(p, &players),
                sonneborn_berger: tiebreak::sonneborn_berger(p, &players),
                average: tiebreak::average(p, &players),
                progress: tiebreak::progress(p),
                played: p.games.len(),
                won: p.won(),
                drawn: p.drawn(),
                lost: p.lost(),
                rank: 0,
            })
            .collect();
        // sort: points, buchholz, SB, average, progress, rating
        let keys: Vec<_> = out
            .iter()
            .map(|s| {
                (
                    s.points,
                    s.buchholz,
                    s.sonneborn_berger,
                    s.average,
                    s.progress,
                    s.player.rating.unwrap_or(0),
                )
            })
            .collect();
        let mut idx: Vec<usize> = (0..out.len()).collect();
        idx.sort_by(|&a, &b| {
            keys[b]
                .partial_cmp(&keys[a])
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        let sorted: Vec<Standing> = idx
            .iter()
            .enumerate()
            .map(|(rank, &i)| {
                let mut s = out[i].clone();
                s.rank = rank + 1;
                s
            })
            .collect();
        Ok(sorted)
    }

    pub fn export(&self, tid: i64) -> Result<serde_json::Value> {
        let (name, format, rounds, current) = self.tournament(tid)?;
        Ok(serde_json::json!({
            "tournament": {"id": tid, "name": name, "format": format.as_str(),
                           "rounds": rounds, "current_round": current},
            "players": self.players(tid)?,
            "standings": self.standings(tid)?,
            "schedule": self.schedule_json(tid).ok(),
            "games": self.round_pairings(tid, current).ok(),
        }))
    }
}
