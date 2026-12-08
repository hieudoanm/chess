# Quickstart

## Create a tournament

```bash
swiss-manager new MyOpen --rounds 7
```

## Add players

```bash
swiss-manager add 1 "Hikaru" --title GM --rating 2800
swiss-manager add 1 "Giri" --title GM --rating 2760
```

## Pair a round

```bash
swiss-manager pair 1
```

Prints the pairings for the next round and stores them.

## Record results

```bash
swiss-manager result 1 1 "Hikaru" "Giri" 1
```

Score is from White's perspective: `1`, `0.5`, or `0`.

## Standings

```bash
swiss-manager standings 1
```

Points plus Buchholz, Sonneborn-Berger, and average tiebreaks.

## Export

```bash
swiss-manager export 1
```

JSON dump of the tournament, players, standings, and games.
