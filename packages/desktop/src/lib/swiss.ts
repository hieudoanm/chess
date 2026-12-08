import type { SwissStanding } from './swiss-types';
import type { Match as AppMatch, Participant as AppParticipant } from '@/types';
import init, {
  pair_round_json,
  round_robin_json,
  standings_json,
} from '@swiss-manager/wasm';

export type { SwissStanding };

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
  };
  points: number;
  games: WasmGame[];
}

/// Map the app's Participant/Match model onto swiss-core's TournamentPlayer.
/// participant1 is treated as White; a completed match with equal scores or
/// no winner is a draw (0.5 each), otherwise winner 1 / loser 0.
const toWasmPlayers = (
  participants: AppParticipant[],
  matches: AppMatch[]
): WasmPlayer[] => {
  const index = new Map(participants.map((p, i) => [p.id, i + 1]));
  const name = new Map(participants.map((p, i) => [i + 1, p.name]));
  const games = new Map<number, WasmGame[]>();

  for (const m of matches) {
    if (m.status !== 'completed') continue;
    const w = index.get(m.participant1Id!);
    const b = index.get(m.participant2Id!);
    if (w === undefined || b === undefined) continue;
    const draw =
      m.winnerId === null || m.participant1Score === m.participant2Score;
    const p1Points = draw ? 0.5 : m.winnerId === m.participant1Id ? 1 : 0;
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
        title: null,
        rating: p.rating != null ? Math.round(p.rating) : null,
        fide_id: null,
      },
      points: gs.reduce((s, g) => s + g.points, 0),
      games: gs,
    };
  });
};

export interface SwissPairing {
  round: number;
  white_id: number | null;
  black_id: number | null;
  bye: boolean;
}

export const swissStandings = async (
  participants: AppParticipant[],
  matches: AppMatch[]
): Promise<SwissStanding[]> => {
  await ensureWasm();
  return JSON.parse(
    standings_json(JSON.stringify(toWasmPlayers(participants, matches)))
  ) as SwissStanding[];
};

export const swissPairRound = async (
  participants: AppParticipant[],
  matches: AppMatch[],
  round: number
): Promise<SwissPairing[]> => {
  await ensureWasm();
  return JSON.parse(
    pair_round_json(JSON.stringify(toWasmPlayers(participants, matches)), round)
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
