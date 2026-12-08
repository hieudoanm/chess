use crate::types::{GameRecord, TournamentPlayer};

/// Buchholz: sum of opponents' final points (games not yet played count 0).
pub fn buchholz(player: &TournamentPlayer, all: &[TournamentPlayer]) -> f64 {
    let points_of = |id: i64| -> f64 {
        all.iter()
            .find(|p| p.player.id == id)
            .map(|p| p.points)
            .unwrap_or(0.0)
    };
    player.games.iter().map(|g| points_of(g.opponent_id)).sum()
}

/// Sonneborn-Berger: points of beaten opponents + half points of drawn ones.
pub fn sonneborn_berger(player: &TournamentPlayer, all: &[TournamentPlayer]) -> f64 {
    let points_of = |id: i64| -> f64 {
        all.iter()
            .find(|p| p.player.id == id)
            .map(|p| p.points)
            .unwrap_or(0.0)
    };
    player
        .games
        .iter()
        .map(|g| match g.points {
            1.0 => points_of(g.opponent_id),
            0.5 => points_of(g.opponent_id) / 2.0,
            _ => 0.0,
        })
        .sum()
}

/// Average of opponents' Buchholz scores.
pub fn average(player: &TournamentPlayer, all: &[TournamentPlayer]) -> f64 {
    if player.games.is_empty() {
        return 0.0;
    }
    let sum: f64 = player
        .games
        .iter()
        .map(|g| {
            all.iter()
                .find(|p| p.player.id == g.opponent_id)
                .map(|p| buchholz(p, all))
                .unwrap_or(0.0)
        })
        .sum();
    sum / player.games.len() as f64
}

/// Progress: average round in which the player's opponents played their games.
pub fn progress(player: &TournamentPlayer) -> f64 {
    if player.games.is_empty() {
        return 0.0;
    }
    let sum: u32 = player.games.iter().map(|g| g.round).sum();
    sum as f64 / player.games.len() as f64
}

/// Whether two players have already met.
pub fn have_met(a: &TournamentPlayer, b_id: i64) -> bool {
    a.games.iter().any(|g| g.opponent_id == b_id)
}

/// Colors played so far.
pub fn color_counts(games: &[GameRecord]) -> (usize, usize) {
    games.iter().fold((0, 0), |(w, b), g| match g.color {
        crate::types::Color::White => (w + 1, b),
        crate::types::Color::Black => (w, b + 1),
    })
}
