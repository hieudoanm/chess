use anyhow::Result;
use clap::{Parser, Subcommand};
use swiss_core::db::Store;
use swiss_core::types::Format;

#[derive(Parser)]
#[command(
    name = "swiss-manager",
    version,
    about = "OpenSwissManager — Swiss-system tournament manager"
)]
struct Cli {
    /// SQLite database path (default: swiss-manager.db in cwd)
    #[arg(long, global = true, default_value = "swiss-manager.db")]
    db: String,

    #[command(subcommand)]
    cmd: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Create a tournament
    New {
        name: String,
        /// swiss | round-robin | single-elimination | double-elimination | group-stage | double-round-robin
        #[arg(long, default_value = "swiss")]
        format: String,
        /// Number of rounds (Swiss only; other formats derive it)
        #[arg(long, default_value_t = 7)]
        rounds: u32,
        /// Group-stage group count
        #[arg(long, default_value_t = 4)]
        groups: usize,
        /// Play a third-place match (elimination formats)
        #[arg(long)]
        third_place: bool,
        /// Double-round-robin legs
        #[arg(long, default_value_t = 2)]
        legs: u32,
    },
    /// List tournaments
    List,
    /// Show tournament info
    Show { id: i64 },
    /// Add a player: name [--title GM] [--rating 2500] [--fide-id 12345] [--seed 1] [--group A]
    Add {
        tournament: i64,
        name: String,
        #[arg(long)]
        title: Option<String>,
        #[arg(long)]
        rating: Option<i64>,
        #[arg(long)]
        fide_id: Option<i64>,
        #[arg(long)]
        seed: Option<i64>,
        #[arg(long)]
        group: Option<String>,
    },
    /// Generate pairings for the next round and print them
    Pair { tournament: i64 },
    /// Show pairings of a round
    Games { tournament: i64, round: u32 },
    /// Record a result: swiss-manager result T R "White Name" "Black Name" 1|0.5|0
    Result {
        tournament: i64,
        round: u32,
        white: String,
        black: String,
        /// Score from White's perspective: 1, 0.5, or 0
        score: f64,
    },
    /// Standings with Buchholz / SB / average tiebreaks
    Standings { tournament: i64 },
    /// Show the planned schedule (slots may be unresolved)
    Schedule { tournament: i64 },
    /// Export tournament as JSON
    Export { tournament: i64 },
}

fn parse_format(s: &str) -> Result<Format> {
    Format::parse(s).ok_or_else(|| {
        anyhow::anyhow!(
            "unknown format '{}' (use swiss, round-robin, single-elimination, double-elimination, group-stage, double-round-robin)",
            s
        )
    })
}

fn main() -> Result<()> {
    let cli = Cli::parse();
    let store = Store::open(&cli.db)?;

    match cli.cmd {
        Commands::New {
            name,
            format,
            rounds,
            groups,
            third_place,
            legs,
        } => {
            let id = store.create_tournament(
                &name,
                parse_format(&format)?,
                rounds,
                groups,
                third_place,
                legs,
            )?;
            println!("created tournament {} ({})", id, name);
        }
        Commands::List => {
            for (id, name, fmt, rounds, current) in store.tournaments()? {
                println!(
                    "{}\t{}\t{}\t{}/{} rounds",
                    id,
                    name,
                    fmt_name(&fmt),
                    current,
                    rounds
                );
            }
        }
        Commands::Show { id } => {
            let (name, fmt, rounds, current) = store.tournament(id)?;
            let n = store.players(id)?.len();
            println!("{} ({})", name, fmt_name(&fmt));
            println!("  players: {}", n);
            println!("  round: {}/{}", current, rounds);
        }
        Commands::Add {
            tournament,
            name,
            title,
            rating,
            fide_id,
            seed,
            group,
        } => {
            let id = store.add_player(
                tournament,
                &name,
                title.as_deref(),
                rating,
                fide_id,
                seed,
                group.as_deref(),
            )?;
            println!("added player {} ({})", id, name);
        }
        Commands::Pair { tournament } => {
            let (_, _, _, current) = store.tournament(tournament)?;
            store.pair_round(tournament, current + 1)?;
            for (w, b, _) in store.round_pairings(tournament, current + 1)? {
                match b {
                    Some(bn) => println!("{} vs {}", w, bn),
                    None => println!("{} — BYE", w),
                }
            }
        }
        Commands::Games { tournament, round } => {
            for (w, b, res) in store.round_pairings(tournament, round)? {
                match b {
                    Some(bn) => println!("{} - {}: {}", w, bn, res.unwrap_or_else(|| "*".into())),
                    None => println!("{} — BYE", w),
                }
            }
        }
        Commands::Result {
            tournament,
            round,
            white,
            black,
            score,
        } => {
            store.record_result(tournament, round, &white, &black, score)?;
            println!(
                "recorded {} - {} = {} in round {}",
                white, black, score, round
            );
        }
        Commands::Standings { tournament } => {
            let standings = store.standings(tournament)?;
            println!(
                "{:>3}  {:<24} {:>4} {:>5} {:>4} {:>5} {:>7} {:>8} {:>7}",
                "#", "player", "W", "D", "L", "pts", "buchh.", "s-b", "avg"
            );
            for s in standings {
                println!(
                    "{:>3}  {:<24} {:>4} {:>5} {:>4} {:>5.1} {:>7.1} {:>8.1} {:>7.1}",
                    s.rank,
                    s.player.name,
                    s.won,
                    s.drawn,
                    s.lost,
                    s.points,
                    s.buchholz,
                    s.sonneborn_berger,
                    s.average
                );
            }
        }
        Commands::Schedule { tournament } => {
            println!(
                "{}",
                serde_json::to_string_pretty(&store.schedule_json(tournament)?)?
            );
        }
        Commands::Export { tournament } => {
            println!(
                "{}",
                serde_json::to_string_pretty(&store.export(tournament)?)?
            );
        }
    }
    Ok(())
}

fn fmt_name(f: &Format) -> &'static str {
    match f {
        Format::Swiss => "swiss",
        Format::RoundRobin => "round-robin",
        Format::SingleElimination => "single-elimination",
        Format::DoubleElimination => "double-elimination",
        Format::GroupStage => "group-stage",
        Format::DoubleRoundRobin => "double-round-robin",
    }
}
