use crate::pairing;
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

fn format_str(f: Format) -> &'static str {
    match f {
        Format::Swiss => "swiss",
        Format::RoundRobin => "round_robin",
    }
}

fn parse_format(s: &str) -> Format {
    match s {
        "round_robin" => Format::RoundRobin,
        _ => Format::Swiss,
    }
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

impl Store {
    pub fn open(path: &str) -> Result<Self> {
        let conn = Connection::open(path).with_context(|| format!("open {}", path))?;
        conn.execute_batch(
            "PRAGMA journal_mode=WAL;
             CREATE TABLE IF NOT EXISTS tournaments(
               id INTEGER PRIMARY KEY, name TEXT NOT NULL, format TEXT NOT NULL,
               rounds INTEGER NOT NULL, current_round INTEGER NOT NULL DEFAULT 0,
               created_at TEXT NOT NULL DEFAULT (datetime('now')));
             CREATE TABLE IF NOT EXISTS players(
               id INTEGER PRIMARY KEY, tournament_id INTEGER NOT NULL,
               name TEXT NOT NULL, title TEXT, rating INTEGER, fide_id INTEGER,
               UNIQUE(tournament_id, name));
             CREATE TABLE IF NOT EXISTS games(
               id INTEGER PRIMARY KEY, tournament_id INTEGER NOT NULL,
               round INTEGER NOT NULL, white_id INTEGER NOT NULL,
               black_id INTEGER, result TEXT,
               UNIQUE(tournament_id, round, white_id));",
        )?;
        Ok(Self { conn })
    }

    pub fn create_tournament(&self, name: &str, format: Format, rounds: u32) -> Result<i64> {
        self.conn.execute(
            "INSERT INTO tournaments(name, format, rounds) VALUES(?1,?2,?3)",
            params![name, format_str(format), rounds as i64],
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
                parse_format(&r.get::<_, String>(2)?),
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
                        parse_format(&r.get::<_, String>(1)?),
                        r.get::<_, i64>(2)? as u32,
                        r.get::<_, i64>(3)? as u32,
                    ))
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

    pub fn add_player(
        &self,
        tid: i64,
        name: &str,
        title: Option<&str>,
        rating: Option<i64>,
        fide_id: Option<i64>,
    ) -> Result<i64> {
        self.conn.execute(
            "INSERT INTO players(tournament_id, name, title, rating, fide_id) VALUES(?1,?2,?3,?4,?5)",
            params![tid, name, title, rating, fide_id],
        )?;
        Ok(self.conn.last_insert_rowid())
    }

    pub fn players(&self, tid: i64) -> Result<Vec<Player>> {
        let mut st = self.conn.prepare(
            "SELECT id, name, title, rating, fide_id FROM players WHERE tournament_id=?1 ORDER BY id",
        )?;
        let rows = st.query_map(params![tid], |r| {
            Ok(Player {
                id: r.get(0)?,
                name: r.get(1)?,
                title: r.get(2)?,
                rating: r.get(3)?,
                fide_id: r.get(4)?,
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
                        let pts = points_for(&result, true).unwrap_or(0.0);
                        tp.points += pts;
                        if let Some(res) = points_for(&result, true) {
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
                    let pts = points_for(&result, false).unwrap_or(0.0);
                    tp.points += pts;
                    if let Some(res) = points_for(&result, false) {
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

    /// Generate and store pairings for `round`, then advance current_round.
    pub fn pair_round(&self, tid: i64, round: u32) -> Result<Vec<Pairing>> {
        let (_, format, rounds, current) = self.tournament(tid)?;
        if round != current + 1 {
            bail!("round {} is not next (current: {})", round, current);
        }
        if round > rounds {
            bail!("tournament already finished ({} rounds)", rounds);
        }
        let players = self.tournament_players(tid)?;
        if players.len() < 2 {
            bail!("need at least 2 players");
        }
        // don't re-pair a round that already has rows
        let existing: i64 = self.conn.query_row(
            "SELECT COUNT(*) FROM games WHERE tournament_id=?1 AND round=?2",
            params![tid, round as i64],
            |r| r.get(0),
        )?;
        if existing > 0 {
            bail!("round {} already paired", round);
        }

        let pairs = match format {
            Format::Swiss => pairing::pair_round(&players, round),
            Format::RoundRobin => pairing::round_robin(&players, rounds),
        };
        for p in &pairs {
            // byes store result '1-0' immediately (a bye is a win)
            let result = if p.bye { Some("1-0".to_string()) } else { None };
            self.conn.execute(
                "INSERT INTO games(tournament_id, round, white_id, black_id, result) VALUES(?1,?2,?3,?4,?5)",
                params![tid, round as i64, p.white_id, p.black_id, result],
            )?;
        }
        self.set_round(tid, round)?;
        Ok(pairs)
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
        let (wid, _bid) = match (wid, bid) {
            (Some(w), Some(b)) => (w, b),
            _ => bail!("player not found (white={:?} black={:?})", white, black),
        };
        let n = self.conn.execute(
            "UPDATE games SET result=?4 WHERE tournament_id=?1 AND round=?2 AND white_id=?3",
            params![tid, round as i64, wid, result],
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
            "tournament": {"id": tid, "name": name, "format": format_str(format),
                           "rounds": rounds, "current_round": current},
            "players": self.players(tid)?,
            "standings": self.standings(tid)?,
            "games": self.round_pairings(tid, current).ok(),
        }))
    }
}
