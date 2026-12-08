use crate::tiebreak;
use crate::types::{Color, Pairing, TournamentPlayer};
use std::collections::HashSet;

/// Rank key: points, then Buchholz, then Sonneborn-Berger, then rating.
fn rank_key(p: &TournamentPlayer, all: &[TournamentPlayer]) -> (f64, f64, f64, i64) {
    (
        p.points,
        tiebreak::buchholz(p, all),
        tiebreak::sonneborn_berger(p, all),
        p.player.rating.unwrap_or(0),
    )
}

fn sort_by_rank(players: &mut [TournamentPlayer], all: &[TournamentPlayer]) {
    let keys: Vec<_> = players.iter().map(|p| rank_key(p, all)).collect();
    let mut idx: Vec<usize> = (0..players.len()).collect();
    idx.sort_by(|&a, &b| {
        keys[b]
            .partial_cmp(&keys[a])
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    let sorted: Vec<TournamentPlayer> = idx.iter().map(|&i| players[i].clone()).collect();
    players.clone_from_slice(&sorted);
}

/// Color choice for `p` against `opp`: prefer the minority color, avoid a
/// third consecutive game of the same color.
fn preferred_color(p: &TournamentPlayer) -> Color {
    let (w, b) = tiebreak::color_counts(&p.games);
    let last = p.games.last().map(|g| g.color);
    if w > b {
        Color::Black
    } else if b > w {
        Color::White
    } else {
        // balanced — alternate
        match last {
            Some(Color::White) => Color::Black,
            _ => Color::White,
        }
    }
}

fn colors_ok(p: &TournamentPlayer, c: Color) -> bool {
    // shortcut: allow at most 3 consecutive games of one color — approximated
    // by "don't exceed a 3-game color deficit streak" via last-two check.
    let last_two = &p.games[p.games.len().saturating_sub(2)..];
    !(last_two.len() == 2 && last_two.iter().all(|g| g.color == c) && last_two[0].color == c)
}

/// Swiss pairing (Dutch-system lite): rank players, pair adjacent
/// score-group members top-down, skipping rematches where possible,
/// balancing colors. Odd field → bye for the lowest-ranked unpaired
/// player in the top score group.
///
/// shortcut: full FIDE Dutch (floaters, color-entropy minimization,
/// rating-difference pairing) is not implemented — adjacent-with-rematch-
/// skip is correct for club-scale Swiss but may differ from
/// swiss-manager.at on edge cases.
pub fn pair_round(players: &[TournamentPlayer], round: u32) -> Vec<Pairing> {
    let mut sorted = players.to_vec();
    sort_by_rank(&mut sorted, players);
    let n = sorted.len();
    if n < 2 {
        return Vec::new();
    }

    let mut paired: HashSet<i64> = HashSet::new();
    let mut out = Vec::new();
    let mut i = 0;
    while i < n {
        if paired.contains(&sorted[i].player.id) {
            i += 1;
            continue;
        }
        // candidate window: next 8 ranked players
        let mut chosen: Option<usize> = None;
        for j in (i + 1)..n.min(i + 9) {
            let cand = &sorted[j];
            if paired.contains(&cand.player.id) || tiebreak::have_met(&sorted[i], cand.player.id) {
                continue;
            }
            chosen = Some(j);
            break;
        }
        // fallback: any unpaired non-rematch further down
        if chosen.is_none() {
            for j in (i + 1)..n {
                let cand = &sorted[j];
                if !paired.contains(&cand.player.id)
                    && !tiebreak::have_met(&sorted[i], cand.player.id)
                {
                    chosen = Some(j);
                    break;
                }
            }
        }
        // last resort: rematch allowed
        if chosen.is_none() {
            for (j, cand) in sorted.iter().enumerate().skip(i + 1) {
                if !paired.contains(&cand.player.id) {
                    chosen = Some(j);
                    break;
                }
            }
        }
        let Some(j) = chosen else { break };
        let (a, b) = (&sorted[i], &sorted[j]);
        // colors: give each their preferred color if compatible
        let a_wants = preferred_color(a);
        let b_wants = preferred_color(b);
        let (aw, bw) =
            if a_wants == b_wants.other() && colors_ok(a, a_wants) && colors_ok(b, b_wants) {
                (a_wants, b_wants)
            } else if colors_ok(a, a_wants) {
                (a_wants, a_wants.other())
            } else {
                (a_wants.other(), a_wants)
            };
        let (white_id, black_id) = match (aw, bw) {
            (Color::White, Color::Black) => (Some(a.player.id), Some(b.player.id)),
            _ => (Some(b.player.id), Some(a.player.id)),
        };
        paired.insert(a.player.id);
        paired.insert(b.player.id);
        out.push(Pairing {
            round,
            white_id,
            black_id,
            bye: false,
            bracket: None,
            group: None,
        });
        i += 1;
    }

    // bye: lowest-ranked player still unpaired
    if let Some(p) = sorted.iter().rev().find(|p| !paired.contains(&p.player.id)) {
        out.push(Pairing {
            round,
            white_id: Some(p.player.id),
            black_id: None,
            bye: true,
            bracket: None,
            group: None,
        });
    }
    out
}

/// Circle-method round-robin schedule (n-1 rounds even, n rounds odd).
pub fn round_robin(players: &[TournamentPlayer], rounds: u32) -> Vec<Pairing> {
    let n = players.len();
    if n < 2 {
        return Vec::new();
    }
    let mut ids: Vec<i64> = players.iter().map(|p| p.player.id).collect();
    if n % 2 == 1 {
        ids.push(-1); // bye marker
    }
    let m = ids.len();
    let mut out = Vec::new();
    for r in 0..rounds.min((m - 1) as u32) {
        let round = r + 1;
        for k in 0..m / 2 {
            let a = ids[k];
            let b = ids[m - 1 - k];
            if a == -1 && b == -1 {
                continue;
            }
            if a == -1 {
                out.push(Pairing {
                    round,
                    white_id: Some(b),
                    black_id: None,
                    bye: true,
                    bracket: None,
                    group: None,
                });
            } else if b == -1 {
                out.push(Pairing {
                    round,
                    white_id: Some(a),
                    black_id: None,
                    bye: true,
                    bracket: None,
                    group: None,
                });
            } else {
                let (w, bl) = if (r + k as u32).is_multiple_of(2) {
                    (a, b)
                } else {
                    (b, a)
                };
                out.push(Pairing {
                    round,
                    white_id: Some(w),
                    black_id: Some(bl),
                    bye: false,
                    bracket: None,
                    group: None,
                });
            }
        }
        ids[..m - 1].rotate_right(1);
    }
    out
}
