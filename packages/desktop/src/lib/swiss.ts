import type {
  SwissFormat,
  SwissSchedule,
  SwissScheduleOpts,
  SwissSlot,
  SwissStanding,
  SwissTournamentPlayer,
} from './swiss-types';
import type { Match as AppMatch, Participant as AppParticipant } from '@/types';
import init, {
  pair_round_json,
  resolve_slot_json,
  round_robin_json,
  schedule_json,
  standings_json,
} from '@swiss-manager/wasm';

export type {
  SwissFormat,
  SwissSchedule,
  SwissScheduleOpts,
  SwissSlot,
  SwissStanding,
  SwissTournamentPlayer,
};

let ready: Promise<void> | null = null;

const ensureWasm = (): Promise<void> => {
  ready ??= init().then(() => undefined);
  return ready;
};

interface WasmGame {
  round: number;
  opponent_id: number;
  opponent_name: string;
  color: 'White' | 'Black';
  points: number;
}

interface WasmPlayer {
  player: {
    id: number;
    name: string;
    title: string | null;
    rating: number | null;
    fide_id: number | null;
    seed?: number | null;
    group?: string | null;
  };
  points: number;
  games: WasmGame[];
}

/// Map the app's Participant/Match model onto swiss-core's TournamentPlayer.
/// participant1 is treated as White; a completed match with equal scores or
/// no winner is a draw (0.5 each), otherwise winner 1 / loser 0.
/// `groupName` resolves a participant's groupId to the Group record name.
export const toWasmPlayers = (
  participants: AppParticipant[],
  matches: AppMatch[],
  groupName?: (groupId: string) => string | undefined
): WasmPlayer[] => {
  const index = new Map(participants.map((p, i) => [p.id, i + 1]));
  const name = new Map(participants.map((p, i) => [i + 1, p.name]));
  const games = new Map<number, WasmGame[]>();

  for (const m of matches) {
    if (m.status !== 'completed' && m.status !== 'walkover') continue;
    const w = index.get(m.participant1Id!);
    if (w === undefined) continue;
    // bye / walkover-by-null: automatic win, phantom opponent -1
    if (m.participant2Id == null) {
      if (m.winnerId === m.participant1Id || m.status === 'walkover') {
        games.set(w, [
          ...(games.get(w) ?? []),
          {
            round: m.round,
            opponent_id: -1,
            opponent_name: 'BYE',
            color: 'White',
            points: 1,
          },
        ]);
      }
      continue;
    }
    const b = index.get(m.participant2Id);
    const draw =
      m.status === 'completed' &&
      (m.winnerId === null || m.participant1Score === m.participant2Score);
    const p1Points = draw
      ? 0.5
      : m.winnerId === m.participant1Id || m.status === 'walkover'
        ? 1
        : 0;
    if (b === undefined) continue;
    const p2Points = draw ? 0.5 : 1 - p1Points;
    games.set(w, [
      ...(games.get(w) ?? []),
      {
        round: m.round,
        opponent_id: b,
        opponent_name: name.get(b) ?? '',
        color: 'White',
        points: p1Points,
      },
    ]);
    games.set(b, [
      ...(games.get(b) ?? []),
      {
        round: m.round,
        opponent_id: w,
        opponent_name: name.get(w) ?? '',
        color: 'Black',
        points: p2Points,
      },
    ]);
  }

  return participants.map((p, i) => {
    const id = i + 1;
    const gs = games.get(id) ?? [];
    return {
      player: {
        id,
        name: p.name,
        title: p.title ?? null,
        rating: p.rating != null ? Math.round(p.rating) : null,
        fide_id: p.fideId ?? null,
        seed: p.seed ?? null,
        group: p.groupId ? (groupName?.(p.groupId) ?? p.groupId) : null,
      },
      points: gs.reduce((s, g) => s + g.points, 0),
      games: gs,
    };
  });
};

/// JSON string of TournamentPlayer[] — shared input for every wasm call.
export const playersJson = (
  participants: AppParticipant[],
  matches: AppMatch[],
  groupName?: (groupId: string) => string | undefined
): string => JSON.stringify(toWasmPlayers(participants, matches, groupName));

const parseOpts = (opts?: SwissScheduleOpts): string =>
  JSON.stringify({
    rounds: opts?.rounds ?? 0,
    groups: opts?.groups ?? 4,
    third_place: opts?.third_place ?? false,
    legs: opts?.legs ?? 2,
    current_round: opts?.current_round ?? 0,
  });

export interface SwissPairing {
  round: number;
  white_id: number | null;
  black_id: number | null;
  bye: boolean;
  bracket?: 'winners' | 'losers' | 'final' | null;
  group?: string | null;
}

export const swissStandings = async (
  participants: AppParticipant[],
  matches: AppMatch[],
  groupName?: (groupId: string) => string | undefined
): Promise<SwissStanding[]> => {
  await ensureWasm();
  return JSON.parse(
    standings_json(playersJson(participants, matches, groupName))
  ) as SwissStanding[];
};

export const swissPairRound = async (
  participants: AppParticipant[],
  matches: AppMatch[],
  round: number,
  groupName?: (groupId: string) => string | undefined
): Promise<SwissPairing[]> => {
  await ensureWasm();
  return JSON.parse(
    pair_round_json(playersJson(participants, matches, groupName), round)
  ) as SwissPairing[];
};

export const swissRoundRobin = async (
  participants: AppParticipant[],
  rounds: number
): Promise<SwissPairing[]> => {
  await ensureWasm();
  return JSON.parse(
    round_robin_json(JSON.stringify(toWasmPlayers(participants, [])), rounds)
  ) as SwissPairing[];
};

/// Planned schedule for any format (slots may be unresolved).
export const swissSchedule = async (
  format: SwissFormat,
  participants: AppParticipant[],
  matches: AppMatch[],
  opts?: SwissScheduleOpts,
  groupName?: (groupId: string) => string | undefined
): Promise<SwissSchedule> => {
  await ensureWasm();
  const pj = playersJson(participants, matches, groupName);
  return JSON.parse(
    schedule_json(format, pj, parseOpts(opts))
  ) as SwissSchedule;
};

/// Resolve a slot to a 0-based index into `participants` or null.
export const resolveSwissSlot = async (
  slot: SwissSlot,
  format: SwissFormat,
  participants: AppParticipant[],
  matches: AppMatch[],
  opts?: SwissScheduleOpts,
  groupName?: (groupId: string) => string | undefined
): Promise<number | null> => {
  await ensureWasm();
  const pj = playersJson(participants, matches, groupName);
  const out = resolve_slot_json(
    JSON.stringify(slot),
    format,
    pj,
    parseOpts(opts)
  );
  return out === 'null' ? null : Number(out);
};
