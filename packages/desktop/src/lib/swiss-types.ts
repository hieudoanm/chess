export type SwissFormat =
  | 'swiss'
  | 'round_robin'
  | 'single_elimination'
  | 'double_elimination'
  | 'group_stage'
  | 'double_round_robin';

export interface SwissPlayer {
  id: number;
  name: string;
  title: string | null;
  rating: number | null;
  fide_id: number | null;
  seed?: number | null;
  group?: string | null;
}

export interface SwissGame {
  round: number;
  opponent_id: number;
  opponent_name: string;
  color: 'White' | 'Black';
  points: number;
}

export interface SwissTournamentPlayer {
  player: SwissPlayer;
  points: number;
  games: SwissGame[];
}

export type SwissSlot =
  | { kind: 'player'; index: number }
  | { kind: 'winner'; round: number; index: number }
  | { kind: 'loser'; round: number; index: number }
  | { kind: 'group_top'; group: number; rank: number };

export interface SwissPlannedPair {
  white: SwissSlot;
  black: SwissSlot | null;
  bye: boolean;
  third_place?: boolean;
  group?: string | null;
}

export interface SwissPlannedRound {
  round: number;
  bracket?: 'winners' | 'losers' | 'final' | null;
  pairs: SwissPlannedPair[];
}

export interface SwissGroupPlan {
  name: string;
  members: number[];
}

export interface SwissSchedule {
  rounds: SwissPlannedRound[];
  groups: SwissGroupPlan[];
}

export interface SwissScheduleOpts {
  rounds?: number;
  groups?: number;
  third_place?: boolean;
  legs?: number;
  current_round?: number;
}

export interface SwissStanding {
  player: SwissPlayer;
  points: number;
  buchholz: number;
  sonneborn_berger: number;
  average: number;
  progress: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  rank: number;
}
