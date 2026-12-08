use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Format {
    Swiss,
    RoundRobin,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Color {
    White,
    Black,
}

impl Color {
    pub fn other(self) -> Self {
        match self {
            Color::White => Color::Black,
            Color::Black => Color::White,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Player {
    pub id: i64,
    pub name: String,
    pub title: Option<String>,
    pub rating: Option<i64>,
    pub fide_id: Option<i64>,
}

/// One completed (or pending) game for a player.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GameRecord {
    pub round: u32,
    pub opponent_id: i64,
    pub opponent_name: String,
    pub color: Color,
    /// Points scored by this player: 1.0 win, 0.5 draw, 0.0 loss.
    pub points: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TournamentPlayer {
    pub player: Player,
    pub points: f64,
    pub games: Vec<GameRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Pairing {
    pub round: u32,
    pub white_id: Option<i64>,
    pub black_id: Option<i64>,
    /// True when this row is a bye (white_id set, black_id None).
    pub bye: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Standing {
    pub player: Player,
    pub points: f64,
    pub buchholz: f64,
    pub sonneborn_berger: f64,
    pub average: f64,
    pub progress: f64,
    pub rank: usize,
}
