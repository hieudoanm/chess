use anyhow::Result;
use clap::Parser;
use crossterm::{
    event::{self, Event, KeyCode, KeyEventKind},
    execute,
    terminal::{disable_raw_mode, enable_raw_mode, EnterAlternateScreen, LeaveAlternateScreen},
};
use ratatui::{
    backend::CrosstermBackend,
    layout::{Constraint, Direction, Layout},
    style::{Color, Modifier, Style},
    text::Line,
    widgets::{Block, Borders, Paragraph, Row, Table, TableState},
    Terminal,
};
use std::io;
use swiss_core::db::Store;

#[derive(Parser)]
#[command(name = "swiss-tui", version, about = "OpenSwissManager terminal UI")]
struct Cli {
    /// SQLite database path (default: swiss-manager.db in cwd)
    #[arg(long, default_value = "swiss-manager.db")]
    db: String,
}

struct App {
    tournaments: Vec<(i64, String, swiss_core::types::Format, u32, u32)>,
    selected: usize,
    table: TableState,
    status: String,
}

fn main() -> Result<()> {
    let cli = Cli::parse();
    let store = Store::open(&cli.db)?;
    let tournaments = store.tournaments()?;
    if tournaments.is_empty() {
        println!(
            "No tournaments in {} — create one with `swiss-manager new`",
            cli.db
        );
        return Ok(());
    }

    enable_raw_mode()?;
    let mut stdout = io::stdout();
    execute!(stdout, EnterAlternateScreen)?;
    let backend = CrosstermBackend::new(stdout);
    let mut terminal = Terminal::new(backend)?;

    let mut app = App {
        tournaments,
        selected: 0,
        table: TableState::default(),
        status: String::new(),
    };

    let result = run(&mut terminal, &store, &mut app);

    disable_raw_mode()?;
    execute!(terminal.backend_mut(), LeaveAlternateScreen)?;
    terminal.show_cursor()?;
    result
}

fn run(
    terminal: &mut Terminal<CrosstermBackend<io::Stdout>>,
    store: &Store,
    app: &mut App,
) -> Result<()> {
    loop {
        terminal.draw(|f| ui(f, store, app))?;
        if let Event::Key(key) = event::read()? {
            if key.kind != KeyEventKind::Press {
                continue;
            }
            match key.code {
                KeyCode::Char('q') | KeyCode::Esc => return Ok(()),
                KeyCode::Down | KeyCode::Char('j') => {
                    app.selected = (app.selected + 1).min(app.tournaments.len() - 1)
                }
                KeyCode::Up | KeyCode::Char('k') => app.selected = app.selected.saturating_sub(1),
                KeyCode::Char('p') => {
                    let (id, name, _, _, current) = &app.tournaments[app.selected];
                    match store.pair_round(*id, *current + 1) {
                        Ok(pairs) => {
                            app.status = format!(
                                "Paired round {} for {} ({} games)",
                                current + 1,
                                name,
                                pairs.len()
                            );
                            app.tournaments = store.tournaments()?;
                        }
                        Err(e) => app.status = format!("pair failed: {e}"),
                    }
                }
                KeyCode::Char('r') => {
                    app.tournaments = store.tournaments()?;
                    app.status = "refreshed".into();
                }
                _ => {}
            }
        }
    }
}

fn ui(f: &mut ratatui::Frame, store: &Store, app: &mut App) {
    let chunks = Layout::default()
        .direction(Direction::Vertical)
        .constraints([Constraint::Min(3), Constraint::Length(1)])
        .split(f.area());
    let body = Layout::default()
        .direction(Direction::Horizontal)
        .constraints([Constraint::Percentage(30), Constraint::Percentage(70)])
        .split(chunks[0]);

    // left: tournament list
    let items: Vec<Line> = app
        .tournaments
        .iter()
        .enumerate()
        .map(|(i, (_, name, fmt, rounds, current))| {
            let mark = if i == app.selected { ">" } else { " " };
            Line::from(format!(
                "{} {} ({}/{}) {:?}",
                mark, name, current, rounds, fmt
            ))
            .style(if i == app.selected {
                Style::default()
                    .fg(Color::Cyan)
                    .add_modifier(Modifier::BOLD)
            } else {
                Style::default()
            })
        })
        .collect();
    let list =
        Paragraph::new(items).block(Block::default().borders(Borders::ALL).title("Tournaments"));
    f.render_widget(list, body[0]);

    // right: standings + pairings of selected tournament
    let (tid, name, _, _, current) = &app.tournaments[app.selected];
    let (tid, name, current) = (*tid, name.clone(), *current);
    let right = Layout::default()
        .direction(Direction::Vertical)
        .constraints([Constraint::Percentage(60), Constraint::Percentage(40)])
        .split(body[1]);

    let standings = store.standings(tid).unwrap_or_default();
    let header = Row::new(vec!["#", "Player", "Pts", "Buchh.", "S-B", "Avg"])
        .style(Style::default().add_modifier(Modifier::BOLD));
    let rows: Vec<Row> = standings
        .iter()
        .map(|s| {
            Row::new(vec![
                s.rank.to_string(),
                s.player.name.clone(),
                format!("{:.1}", s.points),
                format!("{:.1}", s.buchholz),
                format!("{:.1}", s.sonneborn_berger),
                format!("{:.1}", s.average),
            ])
        })
        .collect();
    let widths = [
        Constraint::Length(4),
        Constraint::Min(16),
        Constraint::Length(6),
        Constraint::Length(7),
        Constraint::Length(7),
        Constraint::Length(7),
    ];
    let table = Table::new(rows, widths).header(header).block(
        Block::default()
            .borders(Borders::ALL)
            .title(format!("Standings — {}", name)),
    );
    f.render_stateful_widget(table, right[0], &mut app.table);

    let games = if current > 0 {
        store.round_pairings(tid, current).unwrap_or_default()
    } else {
        Vec::new()
    };
    let game_lines: Vec<Line> = if games.is_empty() {
        vec![Line::from(
            "no pairings yet — press p to pair the next round",
        )]
    } else {
        games
            .iter()
            .map(|(w, b, res)| {
                let r = res.clone().unwrap_or_else(|| "*".into());
                match b {
                    Some(bn) => Line::from(format!("{} - {}  {}", w, bn, r)),
                    None => Line::from(format!("{} — BYE", w)),
                }
            })
            .collect()
    };
    let games_widget = Paragraph::new(game_lines).block(
        Block::default()
            .borders(Borders::ALL)
            .title(format!("Round {} pairings", current)),
    );
    f.render_widget(games_widget, right[1]);

    // status bar
    let status = Paragraph::new(app.status.clone()).style(Style::default().fg(Color::DarkGray));
    f.render_widget(status, chunks[1]);
}
