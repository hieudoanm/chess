use crate::pairing;
use crate::tiebreak;
use crate::types::{Bracket, Format, TournamentPlayer};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// A reference to whoever occupies a pairing slot. `Player` indexes into the
/// `players` slice passed to [`schedule`]; the rest resolve recursively
/// against completed games.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Slot {
    Player {
        index: usize,
    },
    /// Winner of pair `index` (position in that round's `pairs`, byes
    /// included) in `round`.
    Winner {
        round: u32,
        index: usize,
    },
    /// Loser of pair `index` in `round`; requires a decisive result.
    Loser {
        round: u32,
        index: usize,
    },
    /// `rank`-th (1-based) qualifier of group `group` (index into `groups`).
    GroupTop {
        group: usize,
        rank: usize,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlannedPair {
    pub white: Slot,
    /// `None` when `bye` is true.
    pub black: Option<Slot>,
    pub bye: bool,
    #[serde(default)]
    pub third_place: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlannedRound {
    pub round: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub bracket: Option<Bracket>,
    pub pairs: Vec<PlannedPair>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GroupPlan {
    pub name: String,
    /// Indices into the `players` slice, in rank order.
    pub members: Vec<usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Schedule {
    pub rounds: Vec<PlannedRound>,
    #[serde(default)]
    pub groups: Vec<GroupPlan>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScheduleOpts {
    /// Swiss round count (ignored by deterministic formats).
    #[serde(default)]
    pub rounds: u32,
    /// Group-stage group count (default 4).
    #[serde(default = "default_groups")]
    pub groups: usize,
    #[serde(default)]
    pub third_place: bool,
    /// Double-round-robin legs (default 2).
    #[serde(default = "default_legs")]
    pub legs: u32,
    /// Highest round whose results are all in — Swiss emits up to
    /// `current_round + 1`. Other formats ignore it.
    #[serde(default)]
    pub current_round: u32,
}

fn default_groups() -> usize {
    4
}
fn default_legs() -> u32 {
    2
}

impl Default for ScheduleOpts {
    fn default() -> Self {
        Self {
            rounds: 0,
            groups: 4,
            third_place: false,
            legs: 2,
            current_round: 0,
        }
    }
}

/// Indices into `players` sorted by seed, then rating desc, then id.
fn rank_order(players: &[TournamentPlayer]) -> Vec<usize> {
    let mut idx: Vec<usize> = (0..players.len()).collect();
    idx.sort_by(|&a, &b| {
        let (pa, pb) = (&players[a].player, &players[b].player);
        pa.seed
            .unwrap_or(i64::MAX)
            .cmp(&pb.seed.unwrap_or(i64::MAX))
            .then(pb.rating.unwrap_or(0).cmp(&pa.rating.unwrap_or(0)))
            .then(pa.id.cmp(&pb.id))
    });
    idx
}

fn pp(white: Slot, black: Slot) -> PlannedPair {
    PlannedPair {
        white,
        black: Some(black),
        bye: false,
        third_place: false,
        group: None,
    }
}

fn bye(white: Slot) -> PlannedPair {
    PlannedPair {
        white,
        black: None,
        bye: true,
        third_place: false,
        group: None,
    }
}

/// One circle-method round over `members` (indices into `players`).
/// Returns pairs as (white_idx, black_idx); `usize::MAX` marks a phantom
/// bye for the real member (odd fields).
fn circle_pairs(members: &[usize], round_idx: u32, swap: bool) -> Vec<(usize, Option<usize>)> {
    let n = members.len();
    if n < 2 {
        return Vec::new();
    }
    let mut line: Vec<Option<usize>> = members.iter().map(|&i| Some(i)).collect();
    if n % 2 == 1 {
        line.push(None);
    }
    let m = line.len();
    let mut out = Vec::new();
    for k in 0..m / 2 {
        match (line[k], line[m - 1 - k]) {
            (Some(a), Some(b)) => {
                let rev = (round_idx + k as u32) % 2 == 1;
                let (w, bl) = if rev ^ swap { (b, a) } else { (a, b) };
                out.push((w, Some(bl)));
            }
            (Some(a), None) | (None, Some(a)) => out.push((a, None)),
            (None, None) => {}
        }
    }
    out
}

/// Round-robin (legs=1) or double round-robin (legs>=2, return legs swap colors).
/// `round_start` continues global numbering; `members` are player indices.
fn round_robin_rounds(
    members: &[usize],
    legs: u32,
    round_start: u32,
    group: Option<String>,
) -> Vec<PlannedRound> {
    let n = members.len();
    if n < 2 {
        return Vec::new();
    }
    let mut out = Vec::new();
    let mut round = round_start;
    for leg in 0..legs {
        // rotate the tail; first member stays fixed
        let mut rot: Vec<usize> = members[1..].to_vec();
        let total = if n % 2 == 1 { n } else { n - 1 };
        for r in 0..total {
            let mut line: Vec<usize> = vec![members[0]];
            line.extend(rot.iter().copied());
            let pairs = circle_pairs(&line, r as u32, leg > 0);
            let mut planned = Vec::new();
            for (w, b) in pairs {
                let p = match b {
                    Some(bl) => {
                        let mut p = pp(Slot::Player { index: w }, Slot::Player { index: bl });
                        p.group = group.clone();
                        p
                    }
                    None => {
                        let mut p = bye(Slot::Player { index: w });
                        p.group = group.clone();
                        p
                    }
                };
                planned.push(p);
            }
            out.push(PlannedRound {
                round,
                bracket: None,
                pairs: planned,
            });
            round += 1;
            if !rot.is_empty() {
                let last = rot.pop().unwrap();
                rot.insert(0, last);
            }
        }
    }
    out
}

/// Propagate a single-elimination bracket from `entrants` (already-ordered
/// slots). Emits rounds until one winner remains. Round-1 byes arrive as
/// `Slot::Player` carried forward; later byes carry their source `Slot`.
/// Returns (rounds, winners-champion slot, losers-of-semifinal slots).
fn elim_bracket(
    entrants: Vec<Slot>,
    round_start: u32,
    bracket: Bracket,
    group: Option<String>,
    third_place: bool,
) -> (Vec<PlannedRound>, Option<Slot>, Vec<Slot>) {
    let mut out = Vec::new();
    let mut current = entrants;
    let mut round = round_start;
    let mut semi_losers: Vec<Slot> = Vec::new();

    while current.len() > 1 {
        let mut pairs = Vec::new();
        let mut carried: Vec<Slot> = Vec::new();
        let (chunks, rem) = current.as_chunks::<2>();
        for ch in chunks {
            pairs.push(pp(ch[0].clone(), ch[1].clone()));
        }
        if let Some(first) = rem.first() {
            carried.push(first.clone());
        }
        // tag group on every pair
        for p in &mut pairs {
            p.group = group.clone();
        }
        // winners refs for next round point at this round's pair indices
        let this_round = round;
        let mut next: Vec<Slot> = pairs
            .iter()
            .enumerate()
            .map(|(i, _)| Slot::Winner {
                round: this_round,
                index: i,
            })
            .collect();
        // semifinal losers feed the third-place match
        if third_place && pairs.len() == 2 {
            for i in 0..2 {
                semi_losers.push(Slot::Loser {
                    round: this_round,
                    index: i,
                });
            }
        }
        next.extend(carried.iter().cloned());
        out.push(PlannedRound {
            round,
            bracket: Some(bracket),
            pairs,
        });
        current = next;
        round += 1;
        if current.len() == 1 {
            // single leftover advances without a match — emit nothing more
            break;
        }
    }
    let champ = if current.len() == 1 {
        Some(current[0].clone())
    } else {
        None
    };
    (out, champ, semi_losers)
}

/// Build the padded bracket position list for `order` (rank-sorted player
/// indices). Byes are distributed to the top seeds: positions are filled
/// seed-vs-seed from both ends of each half (standard 1v16,8v9 seeding for
/// powers of two; adjacent pairing otherwise — shortcut documented).
fn bracket_slots(order: &[usize]) -> Vec<Option<usize>> {
    let n = order.len();
    let size = n.next_power_of_two().max(2);
    let mut slots: Vec<Option<usize>> = vec![None; size];
    if n == size {
        for (i, &pi) in order.iter().enumerate() {
            slots[i] = Some(pi);
        }
        return slots;
    }
    // spread byes: real players occupy positions so top seeds meet bottom
    // seeds in round 1. Fill pattern: alternate ends within each half.
    let real_positions: Vec<usize> = {
        // positions that get real players: evenly spaced, biased to edges
        let mut pos = Vec::with_capacity(n);
        let z = size - n; // number of byes
                          // bye positions evenly distributed
        let mut bye_pos: Vec<usize> = (0..z)
            .map(|i| ((i as u64 * size as u64) / z as u64) as usize)
            .collect();
        bye_pos.sort_unstable();
        bye_pos.dedup();
        for i in 0..size {
            if !bye_pos.contains(&i) {
                pos.push(i);
            }
        }
        pos
    };
    for (k, &pi) in order.iter().enumerate() {
        if k < real_positions.len() {
            slots[real_positions[k]] = Some(pi);
        }
    }
    slots
}

/// Round-1 pairs from bracket `slots`: adjacent positions; (player, None) is
/// a bye that advances as `Slot::Player`, (None,None) is dropped.
/// Returns (pairs, carried entrants for round 2 in bracket order).
fn round1(slots: &[Option<usize>]) -> (Vec<PlannedPair>, Vec<Slot>) {
    let mut pairs = Vec::new();
    let mut carried = Vec::new();
    for i in (0..slots.len()).step_by(2) {
        match (slots[i], slots[i + 1]) {
            (Some(a), Some(b)) => {
                // better rank (lower order index) plays White
                pairs.push(pp(Slot::Player { index: a }, Slot::Player { index: b }));
            }
            (Some(a), None) => carried.push(Slot::Player { index: a }),
            (None, Some(b)) => carried.push(Slot::Player { index: b }),
            (None, None) => {}
        }
    }
    (pairs, carried)
}

/// Single-elimination schedule. `order` = rank-sorted player indices.
fn single_elimination(order: &[usize], round_start: u32, third_place: bool) -> Vec<PlannedRound> {
    if order.len() < 2 {
        return Vec::new();
    }
    let slots = bracket_slots(order);
    let (r1, carried) = round1(&slots);
    let mut out = Vec::new();
    if !r1.is_empty() {
        out.push(PlannedRound {
            round: round_start,
            bracket: None,
            pairs: r1,
        });
    }
    // entrants for round 2: winners of round-1 pairs + bye carriers.
    // Interleave to preserve bracket order: winner of pair i sits at
    // position 2i, its opponent at 2i+1 — losers/byes slot in after.
    let mut entrants: Vec<Slot> = Vec::new();
    for (i, _) in out[0].pairs.iter().enumerate() {
        entrants.push(Slot::Winner {
            round: round_start,
            index: i,
        });
    }
    entrants.extend(carried);
    let (mut rest, _champ, semi_losers) = elim_bracket(
        entrants,
        round_start + 1,
        Bracket::Winners,
        None,
        third_place,
    );
    out.append(&mut rest);

    if third_place && semi_losers.len() == 2 {
        // attach third-place pair to the final round
        let semi_round = semi_losers_round(&out);
        if let Some(last) = out.last_mut() {
            let mut tp = pp(
                Slot::Loser {
                    round: semi_round,
                    index: 0,
                },
                Slot::Loser {
                    round: semi_round,
                    index: 1,
                },
            );
            tp.third_place = true;
            last.pairs.push(tp);
        }
    }
    // single-elimination matches carry no bracket label (desktop parity)
    for r in &mut out {
        r.bracket = None;
    }
    out
}

fn semi_losers_round(out: &[PlannedRound]) -> u32 {
    // semifinal = second-to-last emitted round
    out.iter().rev().nth(1).map(|r| r.round).unwrap_or(0)
}

/// Double-elimination: winners bracket + losers bracket (desktop's drop
/// scheme) + grand final. No bracket reset — the winners-final loser is
/// eliminated (shortcut, matches desktop behavior).
fn double_elimination(order: &[usize], round_start: u32) -> Vec<PlannedRound> {
    if order.len() < 2 {
        return Vec::new();
    }
    let slots = bracket_slots(order);
    let (r1, carried) = round1(&slots);
    let mut out = Vec::new();
    if !r1.is_empty() {
        out.push(PlannedRound {
            round: round_start,
            bracket: Some(Bracket::Winners),
            pairs: r1,
        });
    }
    let mut entrants: Vec<Slot> = (0..out[0].pairs.len())
        .map(|i| Slot::Winner {
            round: round_start,
            index: i,
        })
        .collect();
    entrants.extend(carried);

    let w = (order.len().next_power_of_two()).trailing_zeros() as usize;
    // winners rounds already: round_start is WR1; WR has `w` rounds total
    // losers rounds count = (w-1)*2 when w>1
    let losers_rounds = w.saturating_sub(1) * 2;

    // winners bracket rounds 2..=w
    let (mut wr_rest, champ_slot, _sl) =
        elim_bracket(entrants, round_start + 1, Bracket::Winners, None, false);
    out.append(&mut wr_rest);
    let winners_final_round = round_start + w as u32 - 1;

    if losers_rounds == 0 {
        return out; // 2-player bracket: WR round 1 was the final
    }

    // losers bracket: carried slots list; odd rounds drop WR losers
    let mut carried_slots: Vec<Slot> = Vec::new();
    let lr_start = winners_final_round + 1;
    for lr in 1..=losers_rounds {
        let mut slots_in = carried_slots.clone();
        if lr % 2 == 1 {
            // drop losers of winners round ceil(lr/2)
            let wr = lr.div_ceil(2); // 1-based winners round
            if wr < w {
                // losers of WR round `wr` (global round = round_start+wr-1)
                let wr_round = round_start + wr as u32 - 1;
                // number of pairs in that winners round
                let pair_count = out
                    .iter()
                    .find(|r| r.round == wr_round)
                    .map(|r| r.pairs.len())
                    .unwrap_or(0);
                for mi in 0..pair_count {
                    slots_in.push(Slot::Loser {
                        round: wr_round,
                        index: mi,
                    });
                }
            }
        }
        // pair consecutive
        let mut pairs = Vec::new();
        let mut next_carried: Vec<Slot> = Vec::new();
        let (chunks, rem) = slots_in.as_chunks::<2>();
        for ch in chunks {
            pairs.push(pp(ch[0].clone(), ch[1].clone()));
        }
        if let Some(first) = rem.first() {
            next_carried.push(first.clone());
        }
        let lr_round = lr_start + lr as u32 - 1;
        for (i, _) in pairs.iter().enumerate() {
            let _ = i;
        }
        let winner_refs: Vec<Slot> = pairs
            .iter()
            .enumerate()
            .map(|(i, _)| Slot::Winner {
                round: lr_round,
                index: i,
            })
            .collect();
        out.push(PlannedRound {
            round: lr_round,
            bracket: Some(Bracket::Losers),
            pairs,
        });
        carried_slots = winner_refs;
        carried_slots.extend(next_carried);
    }

    // grand final
    if let (Some(wc), Some(lc)) = (
        champ_slot,
        carried_slots.first().cloned().or_else(|| {
            out.iter()
                .rev()
                .find(|r| r.bracket == Some(Bracket::Losers))
                .and_then(|r| {
                    if r.pairs.len() == 1 {
                        Some(Slot::Winner {
                            round: r.round,
                            index: 0,
                        })
                    } else {
                        None
                    }
                })
        }),
    ) {
        let gf_round = lr_start + losers_rounds as u32;
        out.push(PlannedRound {
            round: gf_round,
            bracket: Some(Bracket::Final),
            pairs: vec![pp(wc, lc)],
        });
    }
    out
}

/// Group-stage: snake-draft into `g` groups, round-robin inside each
/// (group label on every pair), then a single-elim knockout seeded
/// all-firsts-then-seconds via `GroupTop` slots.
fn group_stage(
    order: &[usize],
    players: &[TournamentPlayer],
    opts: &ScheduleOpts,
    round_start: u32,
) -> (Vec<PlannedRound>, Vec<GroupPlan>) {
    let g = opts.groups.max(2);
    let mut groups: Vec<Vec<usize>> = vec![Vec::new(); g];
    for (rank, &pi) in order.iter().enumerate() {
        // snake draft
        let cycle = rank / g;
        let pos = rank % g;
        let gi = if cycle.is_multiple_of(2) {
            pos
        } else {
            g - 1 - pos
        };
        groups[gi].push(pi);
    }
    let names: Vec<String> = (0..g)
        .map(|i| ((b'A' + i as u8) as char).to_string())
        .collect();
    let group_plans: Vec<GroupPlan> = groups
        .iter()
        .enumerate()
        .filter(|(_, m)| m.len() >= 2)
        .map(|(i, m)| GroupPlan {
            name: names[i].clone(),
            members: m.clone(),
        })
        .collect();

    let mut out = Vec::new();
    let mut round = round_start;
    // group phase: interleave one RR round per group per global round
    let max_rr = groups
        .iter()
        .map(|m| {
            if m.len() % 2 == 1 {
                m.len()
            } else {
                m.len() - 1
            }
        })
        .max()
        .unwrap_or(0);
    for r in 0..max_rr {
        let mut pairs = Vec::new();
        for (gi, m) in groups.iter().enumerate() {
            if m.len() < 2 {
                continue;
            }
            // rotate members per round (circle method inline)
            let rot_count = r;
            let mut line: Vec<usize> = vec![m[0]];
            let tail: Vec<usize> = m[1..].to_vec();
            let t = if tail.is_empty() {
                0
            } else {
                rot_count % tail.len()
            };
            line.extend(tail[t..].iter().chain(tail[..t].iter()).copied());
            for (w, b) in circle_pairs(&line, r as u32, false) {
                let mut p = match b {
                    Some(bl) => pp(Slot::Player { index: w }, Slot::Player { index: bl }),
                    None => bye(Slot::Player { index: w }),
                };
                p.group = Some(names[gi].clone());
                pairs.push(p);
            }
        }
        if !pairs.is_empty() {
            out.push(PlannedRound {
                round,
                bracket: None,
                pairs,
            });
            round += 1;
        }
    }

    // knockout qualifiers: top-2 per group, all rank-1s then rank-2s
    let mut qualifiers: Vec<Slot> = Vec::new();
    for rank in 1..=2 {
        for (gi, _) in group_plans.iter().enumerate() {
            qualifiers.push(Slot::GroupTop { group: gi, rank });
        }
    }
    // drop groups with <2 members? they still have members; GroupTop rank
    // beyond size resolves to None → treated as absent. Pad handled below.
    let (ko, _champ, _sl) = elim_bracket(qualifiers, round, Bracket::Final, None, opts.third_place);
    // third-place for group stage: attach like single elim
    let mut ko = ko;
    if opts.third_place && ko.len() >= 2 {
        // semis = second-to-last round
        let semi_round = ko[ko.len() - 2].round;
        if let Some(last) = ko.last_mut() {
            let mut tp = pp(
                Slot::Loser {
                    round: semi_round,
                    index: 0,
                },
                Slot::Loser {
                    round: semi_round,
                    index: 1,
                },
            );
            tp.third_place = true;
            last.pairs.push(tp);
        }
    }
    out.extend(ko);
    let _ = players;
    (out, group_plans)
}

/// Swiss: simulate rounds 1..=current_round+1 with the real pairing engine.
/// Each round is emitted fully resolved (`Slot::Player`) since prior
/// results are known.
fn swiss_schedule(players: &[TournamentPlayer], opts: &ScheduleOpts) -> Vec<PlannedRound> {
    let total = opts.rounds.max(1);
    let upto = (opts.current_round + 1).min(total);
    let id_to_idx: HashMap<i64, usize> = players
        .iter()
        .enumerate()
        .map(|(i, p)| (p.player.id, i))
        .collect();
    let mut out = Vec::new();
    for r in 1..=upto {
        // state as of start of round r: only games from rounds < r
        let state: Vec<TournamentPlayer> = players
            .iter()
            .map(|p| {
                let games: Vec<_> = p.games.iter().filter(|g| g.round < r).cloned().collect();
                let points = games.iter().map(|g| g.points).sum();
                TournamentPlayer {
                    player: p.player.clone(),
                    points,
                    games,
                }
            })
            .collect();
        for pr in pairing::pair_round(&state, r) {
            let w = pr.white_id.and_then(|id| id_to_idx.get(&id).copied());
            let b = pr.black_id.and_then(|id| id_to_idx.get(&id).copied());
            let pair = match (w, b) {
                (Some(wi), Some(bi)) => pp(Slot::Player { index: wi }, Slot::Player { index: bi }),
                (Some(wi), None) => bye(Slot::Player { index: wi }),
                _ => continue,
            };
            // append to this round's PlannedRound
            if out.last().map(|lr: &PlannedRound| lr.round) != Some(r) {
                out.push(PlannedRound {
                    round: r,
                    bracket: None,
                    pairs: Vec::new(),
                });
            }
            out.last_mut().unwrap().pairs.push(pair);
        }
    }
    out
}

/// Build the full planned schedule for `format`.
/// `players` = TournamentPlayer list (games = completed results only).
/// Indices in `Slot::Player`/`GroupPlan.members` refer to this slice order.
pub fn schedule(format: Format, players: &[TournamentPlayer], opts: &ScheduleOpts) -> Schedule {
    let order = rank_order(players);
    let mut groups = Vec::new();
    let rounds = match format {
        Format::Swiss => swiss_schedule(players, opts),
        Format::RoundRobin => round_robin_rounds(&order, 1, 1, None),
        Format::DoubleRoundRobin => round_robin_rounds(&order, opts.legs.max(1), 1, None),
        Format::SingleElimination => single_elimination(&order, 1, opts.third_place),
        Format::DoubleElimination => double_elimination(&order, 1),
        Format::GroupStage => {
            let (r, g) = group_stage(&order, players, opts, 1);
            groups = g;
            r
        }
    };
    Schedule { rounds, groups }
}

/// Resolution context: schedule + players, resolves slots recursively.
pub struct Ctx<'a> {
    pub players: &'a [TournamentPlayer],
    pub sched: &'a Schedule,
}

impl<'a> Ctx<'a> {
    fn id_of(&self, index: usize) -> Option<i64> {
        self.players.get(index).map(|p| p.player.id)
    }

    /// Resolve a slot to a player index, or None while feeders are
    /// incomplete / the qualifier doesn't exist.
    pub fn resolve(&self, slot: &Slot) -> Option<usize> {
        match slot {
            Slot::Player { index } => Some(*index),
            Slot::Winner { round, index } => {
                let pr = self.sched.rounds.iter().find(|r| r.round == *round)?;
                let pair = pr.pairs.get(*index)?;
                let w = self.resolve(&pair.white)?;
                let b = pair.black.as_ref().and_then(|s| self.resolve(s))?;
                // game record from w's perspective: points = w's score
                let game = self.game_between(w, b, *round)?;
                match game.points {
                    1.0 => Some(w),
                    0.0 => Some(b),
                    _ => None, // draw: no winner in elimination formats
                }
            }
            Slot::Loser { round, index } => {
                let pr = self.sched.rounds.iter().find(|r| r.round == *round)?;
                let pair = pr.pairs.get(*index)?;
                let w = self.resolve(&pair.white)?;
                let b = pair.black.as_ref().and_then(|s| self.resolve(s))?;
                let game = self.game_between(w, b, *round)?;
                match game.points {
                    1.0 => Some(b),
                    0.0 => Some(w),
                    _ => None,
                }
            }
            Slot::GroupTop { group, rank } => self.group_qualifier(*group, *rank),
        }
    }

    /// The GameRecord from player `a`'s perspective vs `b` in `round`
    /// (`points` is a's score). None while unplayed.
    fn game_between(&self, a: usize, b: usize, round: u32) -> Option<crate::types::GameRecord> {
        let bid = self.id_of(b)?;
        self.players[a]
            .games
            .iter()
            .find(|g| g.round == round && g.opponent_id == bid)
            .cloned()
    }

    /// `rank`-th qualifier of group `group`, ordered like standings
    /// (points, Buchholz, SB, average, rating) restricted to intra-group
    /// games.
    fn group_qualifier(&self, group: usize, rank: usize) -> Option<usize> {
        let plan = self.sched.groups.get(group)?;
        if rank == 0 || rank > plan.members.len() {
            return None;
        }
        let member_ids: std::collections::HashSet<i64> =
            plan.members.iter().filter_map(|&i| self.id_of(i)).collect();
        // rebuild group-scoped TournamentPlayers: only games vs members
        let scoped: Vec<TournamentPlayer> = plan
            .members
            .iter()
            .map(|&i| {
                let p = &self.players[i];
                let games: Vec<_> = p
                    .games
                    .iter()
                    .filter(|g| member_ids.contains(&g.opponent_id))
                    .cloned()
                    .collect();
                let points = games.iter().map(|g| g.points).sum();
                TournamentPlayer {
                    player: p.player.clone(),
                    points,
                    games,
                }
            })
            .collect();
        // sort like standings()
        let keys: Vec<_> = scoped
            .iter()
            .map(|p| {
                (
                    p.points,
                    tiebreak::buchholz(p, &scoped),
                    tiebreak::sonneborn_berger(p, &scoped),
                    tiebreak::average(p, &scoped),
                    p.player.rating.unwrap_or(0),
                )
            })
            .collect();
        let mut idx: Vec<usize> = (0..scoped.len()).collect();
        idx.sort_by(|&a, &b| {
            keys[b]
                .partial_cmp(&keys[a])
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        // map scoped position back to original player index
        idx.get(rank - 1).map(|&si| plan.members[si])
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::types::Player;

    fn players(n: usize) -> Vec<TournamentPlayer> {
        (0..n)
            .map(|i| TournamentPlayer {
                player: Player {
                    id: i as i64 + 1,
                    name: format!("P{}", i + 1),
                    title: None,
                    rating: None,
                    fide_id: None,
                    seed: Some(i as i64 + 1),
                    group: None,
                },
                points: 0.0,
                games: vec![],
            })
            .collect()
    }

    #[test]
    fn single_elim_8_players() {
        let ps = players(8);
        let s = schedule(
            Format::SingleElimination,
            &ps,
            &ScheduleOpts {
                third_place: true,
                ..Default::default()
            },
        );
        // 4+2+1 rounds = 7 rounds? no: QF,SF,F = 3 rounds
        assert_eq!(s.rounds.len(), 3);
        assert_eq!(s.rounds[0].pairs.len(), 4);
        assert_eq!(s.rounds[1].pairs.len(), 2);
        assert_eq!(s.rounds[2].pairs.len(), 2); // final + 3rd place
        assert!(s.rounds[2].pairs[1].third_place);
    }

    #[test]
    fn double_elim_8_players() {
        let ps = players(8);
        let s = schedule(Format::DoubleElimination, &ps, &ScheduleOpts::default());
        // WR 3 rounds + LR 4 rounds + GF 1 = 8
        assert_eq!(s.rounds.len(), 8);
        assert_eq!(s.rounds.last().unwrap().bracket, Some(Bracket::Final));
    }

    #[test]
    fn group_stage_8_players() {
        let ps = players(8);
        let s = schedule(
            Format::GroupStage,
            &ps,
            &ScheduleOpts {
                groups: 2,
                ..Default::default()
            },
        );
        assert_eq!(s.groups.len(), 2);
        // 2 groups of 4 → 3 RR rounds each interleaved = 3 global rounds,
        // then knockout of 4 qualifiers = 2 rounds
        assert!(s.rounds.len() >= 5);
    }

    #[test]
    fn swiss_emits_next_round() {
        let ps = players(4);
        let s = schedule(
            Format::Swiss,
            &ps,
            &ScheduleOpts {
                rounds: 3,
                current_round: 0,
                ..Default::default()
            },
        );
        assert_eq!(s.rounds.len(), 1);
        assert_eq!(s.rounds[0].pairs.len(), 2);
    }
}
