# Tournament formats

OpenSwissManager supports six pairing formats. Each maps onto how real chess
tournaments are actually run — pick the one that matches your event.

## Swiss System

Players are paired each round against opponents with a similar score, with
rematch avoidance and color balancing. The most common format for events with
more players than rounds allow.

Real-world examples:

- **FIDE World Rapid Championship** — pure Swiss, ~13 rounds
- **FIDE Grand Swiss** — invitational Swiss, ~11 rounds
- **Zonal tournaments** — Swiss qualifiers for the Candidates/World Championship
- **Open Swisses** — most weekend congress tournaments

## Round Robin

Every player plays every other player exactly once (circle method). Best for
small elite fields.

Real-world examples:

- **Tata Steel Chess Tournament** — 14 players, single round-robin
- **Sinquefield Cup** — 10 players, single round-robin
- **Candidates Tournament** — double round-robin (each pairing played with
  colors swapped); see below for the dedicated format

## Double Round-Robin

Each pairing is played twice, once with each color. A true "league" table — the
format used when every result must be decisive.

Real-world examples:

- **Candidates Tournament** — 8 players, double round-robin
- **Chess Olympiad Open final round-robin stages** — national teams

## Single Elimination

A pure bracket: win and advance, lose and you're out. Optionally with a
third-place playoff.

Real-world examples:

- **FIDE World Cup** — 206-player knockout, ending in a best-of-4 final
- Most **rapid/blitz playoff stages** after a Swiss qualifying phase

## Double Elimination

Losers drop into a losers' bracket and get a second chance; the grand final is
between the winners- and losers-bracket champions.

Real-world examples:

- **Esports-style brackets** — common in online chess leagues and club
  championships
- Rare at FIDE level, but standard for community tournaments wanting every team
  two lives

## Group Stage + Knockout

Players are snake-drafted into groups (default 4), play a round-robin inside
their group, and the top qualifiers advance to a single-elimination playoff.

Real-world examples:

- **FIDE Grand Prix** — groups of 4–5, group winners advance to knockouts
- **Chess Olympiad Open** — round-robin groups feeding medal matches
- **World Team Championship qualifiers** — group stages into knockout rounds

## Composite formats

Some real events chain formats — e.g. the **FIDE World Blitz Championship** runs
a Swiss qualifying phase, then a single-elimination playoff for the podium.
OpenSwissManager models each phase as its own tournament (run Swiss, then start
a new single-elimination tournament seeded by the results) since a single
tournament has exactly one format.
