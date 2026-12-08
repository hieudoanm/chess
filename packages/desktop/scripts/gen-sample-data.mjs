#!/usr/bin/env node
// Regenerates src/lib/sample-data.ts from packages/data/csv/*.csv (source of truth).
// Run: pnpm gen:sample
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(here, '../../data/csv');
const OUT = join(here, '../src/lib/sample-data.ts');

const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else inQuotes = false;
      } else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      cell = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else if (c !== '\r') cell += c;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [header, ...body] = rows;
  return body.map((r) =>
    Object.fromEntries(header.map((h, i) => [h, r[i] ?? '']))
  );
};

const num = (v) => (v === '' ? undefined : Number(v));
const numOrNull = (v) => (v === '' ? null : Number(v));
const strOrNull = (v) => (v === '' ? null : v);
const flag = (v) => v === '1' || v === 'true';

const read = (name) => parseCsv(readFileSync(join(DATA_DIR, name), 'utf8'));
const fail = (message) => {
  throw new Error(`${message} (in packages/data/csv)`);
};

// --- raw rows --------------------------------------------------------------
const federationRows = read('federations.csv');
const playerRows = read('players.csv');
const seriesRows = read('tournaments.csv');
const editionRows = read('tournament_editions.csv');
const tiebreakerRows = read('tournament_tiebreakers.csv');
const groupRows = read('groups.csv');
const participantRows = read('participants.csv');
const matchRows = read('matches.csv');
const gameRows = read('games.csv');

// --- referential validation (keep the two CSV pipelines honest) -----------
const federationCodes = new Set(federationRows.map((r) => r.code));
const playerIds = new Set(playerRows.map((r) => r.id));
const seriesIds = new Set(seriesRows.map((r) => r.id));
const editionById = new Map(editionRows.map((r) => [r.id, r]));
const groupById = new Map(groupRows.map((r) => [r.id, r]));

if (playerIds.size !== playerRows.length) fail('players.csv has duplicate ids');
if (seriesIds.size !== seriesRows.length)
  fail('tournaments.csv has duplicate ids');
if (editionById.size !== editionRows.length)
  fail('tournament_editions.csv has duplicate ids');

const editionKeys = new Set();
for (const edition of editionRows) {
  if (!seriesIds.has(edition.tournament_id))
    fail(
      `edition ${edition.id}: unknown tournament_id ${edition.tournament_id}`
    );
  const key = `${edition.tournament_id}/${edition.year}/${edition.sequence}`;
  if (editionKeys.has(key))
    fail(`duplicate edition key ${key} (tournament_id/year/sequence)`);
  editionKeys.add(key);
  const startYear = new Date(Number(edition.start_date)).getUTCFullYear();
  if (edition.start_date && Number(edition.year) !== startYear)
    fail(`edition ${edition.id}: year does not match start_date`);
}

for (const group of groupRows) {
  if (!editionById.has(group.tournament_edition_id))
    fail(`group ${group.id}: unknown edition ${group.tournament_edition_id}`);
}

const participantById = new Map();
for (const participant of participantRows) {
  if (participantById.has(participant.id))
    fail(`participants.csv has duplicate id ${participant.id}`);
  participantById.set(participant.id, participant);
  if (!editionById.has(participant.tournament_edition_id))
    fail(`participant ${participant.id}: unknown edition`);
  if (!playerIds.has(participant.player_id))
    fail(
      `participant ${participant.id}: unknown player ${participant.player_id}`
    );
  if (
    participant.federation_code &&
    !federationCodes.has(participant.federation_code)
  )
    fail(
      `participant ${participant.id}: unknown federation ${participant.federation_code}`
    );
  if (participant.group_id) {
    const group = groupById.get(participant.group_id);
    if (!group)
      fail(
        `participant ${participant.id}: unknown group ${participant.group_id}`
      );
    if (group.tournament_edition_id !== participant.tournament_edition_id)
      fail(`participant ${participant.id}: group belongs to another edition`);
  }
}

const isParticipantOf = (id, editionId) =>
  !id || participantById.get(id)?.tournament_edition_id === editionId;

const pairingKeys = new Set();
for (const match of matchRows) {
  if (!editionById.has(match.tournament_edition_id))
    fail(`match ${match.id}: unknown edition ${match.tournament_edition_id}`);
  for (const column of ['participant1_id', 'participant2_id', 'winner_id']) {
    if (match[column] && !participantById.has(match[column]))
      fail(`match ${match.id}: unknown ${column} ${match[column]}`);
    if (!isParticipantOf(match[column], match.tournament_edition_id))
      fail(`match ${match.id}: ${column} belongs to another edition`);
  }
  if (match.participant1_id && match.participant1_id === match.participant2_id)
    fail(`match ${match.id}: participant paired with itself`);
  if (match.participant1_id && match.participant2_id) {
    const key = `${match.tournament_edition_id}/${match.round}/${match.participant1_id}/${match.participant2_id}`;
    if (pairingKeys.has(key)) fail(`duplicate pairing in round ${match.round}`);
    pairingKeys.add(key);
  }
}

const matchIds = new Set(matchRows.map((r) => r.id));
const gameKeys = new Set();
for (const game of gameRows) {
  if (!matchIds.has(game.match_id))
    fail(`game: unknown match_id ${game.match_id}`);
  const key = `${game.match_id}/${game.game_index}`;
  if (gameKeys.has(key)) fail(`duplicate game ${key}`);
  gameKeys.add(key);
}

// Editions with no entries or matches are catalogue-only: they stay in the
// SQLite database but are not loaded into the desktop app as empty tournaments.
const populatedEditionIds = new Set([
  ...participantRows.map((r) => r.tournament_edition_id),
  ...matchRows.map((r) => r.tournament_edition_id),
]);

// --- build app models ------------------------------------------------------
const tiebreakersByTournament = new Map();
for (const r of tiebreakerRows) {
  const entries = tiebreakersByTournament.get(r.tournament_edition_id) ?? [];
  entries.push({ position: num(r.position) ?? 0, tiebreaker: r.tiebreaker });
  tiebreakersByTournament.set(r.tournament_edition_id, entries);
}

const tournaments = editionRows
  .filter((r) => populatedEditionIds.has(r.id))
  .map((r) => {
    const tiebreakers = (tiebreakersByTournament.get(r.id) ?? [])
      .sort((a, b) => a.position - b.position)
      .map((entry) => entry.tiebreaker);
    return {
      id: r.id,
      name: r.name,
      description: r.description,
      format: r.format,
      status: r.status,
      maxParticipants: num(r.max_entries),
      ...(num(r.best_of) !== undefined ? { bestOf: num(r.best_of) } : {}),
      ...(r.scoring_rule ? { scoringRule: r.scoring_rule } : {}),
      ...(flag(r.third_place_playoff) ? { thirdPlacePlayoff: true } : {}),
      ...(tiebreakers.length ? { tiebreakers } : {}),
      createdAt: num(r.created_at),
      updatedAt: num(r.updated_at),
      ...(num(r.start_date) !== undefined
        ? { startDate: num(r.start_date) }
        : {}),
      ...(num(r.end_date) !== undefined ? { endDate: num(r.end_date) } : {}),
      ...(num(r.year) !== undefined ? { year: num(r.year) } : {}),
      ...(r.venue ? { venue: r.venue } : {}),
      ...(flag(r.is_sample) ? { isSample: true } : {}),
    };
  });

const playersById = new Map(
  playerRows.map((r) => [
    r.id,
    {
      name: r.name,
      ...(r.family_name ? { familyName: r.family_name } : {}),
      ...(r.given_name ? { givenName: r.given_name } : {}),
      ...(r.title ? { title: r.title } : {}),
      ...(num(r.fide_id) !== undefined ? { fideId: num(r.fide_id) } : {}),
    },
  ])
);

const participants = participantRows.map((r) => {
  const player = playersById.get(r.player_id);
  if (!player) fail(`participants.csv: unknown player_id ${r.player_id}`);
  return {
    id: r.id,
    tournamentId: r.tournament_edition_id,
    name: player.name,
    ...(player.familyName ? { familyName: player.familyName } : {}),
    ...(player.givenName ? { givenName: player.givenName } : {}),
    ...(num(r.seed) !== undefined ? { seed: num(r.seed) } : {}),
    ...(num(r.rating) !== undefined ? { rating: num(r.rating) } : {}),
    ...(player.title ? { title: player.title } : {}),
    ...(player.fideId !== undefined ? { fideId: player.fideId } : {}),
    ...(r.group_id ? { groupId: r.group_id } : {}),
    ...(r.federation_code ? { federation: r.federation_code } : {}),
  };
});

const setsByMatch = new Map();
for (const r of gameRows) {
  const entries = setsByMatch.get(r.match_id) ?? [];
  entries.push({
    index: num(r.game_index) ?? 0,
    p1Score: num(r.p1_score),
    p2Score: num(r.p2_score),
  });
  setsByMatch.set(r.match_id, entries);
}

const matches = matchRows.map((r) => {
  const sets = (setsByMatch.get(r.id) ?? [])
    .sort((a, b) => a.index - b.index)
    .map(({ p1Score, p2Score }) => ({ p1Score, p2Score }));
  return {
    id: r.id,
    tournamentId: r.tournament_edition_id,
    round: num(r.round),
    ...(r.bracket ? { bracket: r.bracket } : {}),
    ...(num(r.slot_index) !== undefined
      ? { slotIndex: num(r.slot_index) }
      : {}),
    participant1Id: strOrNull(r.participant1_id),
    participant2Id: strOrNull(r.participant2_id),
    participant1Score: numOrNull(r.participant1_score),
    participant2Score: numOrNull(r.participant2_score),
    winnerId: strOrNull(r.winner_id),
    status: r.status,
    ...(num(r.scheduled_at) !== undefined
      ? { scheduledAt: num(r.scheduled_at) }
      : {}),
    ...(r.venue ? { venue: r.venue } : {}),
    ...(flag(r.is_third_place_match) ? { isThirdPlaceMatch: true } : {}),
    ...(sets.length ? { sets } : {}),
  };
});

const groups = groupRows.map((r) => ({
  id: r.id,
  tournamentId: r.tournament_edition_id,
  name: r.name,
  participantIds: participants
    .filter((participant) => participant.groupId === r.id)
    .map((participant) => participant.id),
}));

const emit = (name, type, value) =>
  `export const ${name}: ${type}[] = ${JSON.stringify(value, null, 2)} as unknown as ${type}[];`;

const out = `// GENERATED FILE — edit packages/data/csv/*.csv, then run \`pnpm gen:sample\`.
import type { Tournament, Participant, Match, Group } from '@/types';

${emit('sampleTournaments', 'Tournament', tournaments)}

${emit('sampleParticipants', 'Participant', participants)}

${emit('sampleMatches', 'Match', matches)}

${emit('sampleGroups', 'Group', groups)}
`;

writeFileSync(OUT, out);
console.log(
  `wrote ${OUT}: ${tournaments.length} tournaments, ${participants.length} participants, ${matches.length} matches, ${groups.length} groups`
);
