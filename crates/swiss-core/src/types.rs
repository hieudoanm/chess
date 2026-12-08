use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Format {
    Swiss,
    RoundRobin,
    SingleElimination,
    DoubleElimination,
    GroupStage,
    DoubleRoundRobin,
}

impl Format {
    pub fn parse(s: &str) -> Option<Self> {
        Some(match s {
            "swiss" => Self::Swiss,
            "round_robin" | "round-robin" => Self::RoundRobin,
            "single_elimination" | "single-elimination" => Self::SingleElimination,
            "double_elimination" | "double-elimination" => Self::DoubleElimination,
            "group_stage" | "group-stage" => Self::GroupStage,
            "double_round_robin" | "double-round-robin" => Self::DoubleRoundRobin,
            _ => return None,
        })
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Swiss => "swiss",
            Self::RoundRobin => "round_robin",
            Self::SingleElimination => "single_elimination",
            Self::DoubleElimination => "double_elimination",
            Self::GroupStage => "group_stage",
            Self::DoubleRoundRobin => "double_round_robin",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Bracket {
    Winners,
    Losers,
    Final,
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
    #[serde(default)]
    pub seed: Option<i64>,
    #[serde(default)]
    pub group: Option<String>,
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

impl TournamentPlayer {
    pub fn won(&self) -> usize {
        self.games.iter().filter(|g| g.points == 1.0).count()
    }
    pub fn drawn(&self) -> usize {
        self.games.iter().filter(|g| g.points == 0.5).count()
    }
    pub fn lost(&self) -> usize {
        self.games.iter().filter(|g| g.points == 0.0).count()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Pairing {
    pub round: u32,
    pub white_id: Option<i64>,
    pub black_id: Option<i64>,
    /// True when this row is a bye (white_id set, black_id None).
    pub bye: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub bracket: Option<Bracket>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Standing {
    pub player: Player,
    pub points: f64,
    pub buchholz: f64,
    pub sonneborn_berger: f64,
    pub average: f64,
    pub progress: f64,
    pub played: usize,
    pub won: usize,
    pub drawn: usize,
    pub lost: usize,
    pub rank: usize,
}
