export type TournamentFormat =
  | 'single-elimination'
  | 'double-elimination'
  | 'round-robin'
  | 'swiss'
  | 'group-stage'
  | 'double-round-robin';

export type TournamentStatus =
  'draft' | 'upcoming' | 'in-progress' | 'completed' | 'cancelled';
export type MatchStatus =
  'scheduled' | 'in-progress' | 'completed' | 'postponed' | 'walkover';

export type BestOf = 1 | 3 | 5;

export type MatchScoringRule = 'standard' | 'sets';

export type Tiebreaker =
  'buchholz' | 'sonneborn-berger' | 'average' | 'progress' | 'head-to-head';

export interface MatchSet {
  p1Score: number;
  p2Score: number;
}

export interface Tournament {
  id: string;
  name: string;
  description: string;
  format: TournamentFormat;
  status: TournamentStatus;
  maxParticipants: number;
  createdAt: number;
  updatedAt: number;
  startDate?: number;
  endDate?: number;
  isSample?: boolean;
  year?: number;
  venue?: string;
  bestOf?: BestOf;
  scoringRule?: MatchScoringRule;
  thirdPlacePlayoff?: boolean;
  tiebreakers?: Tiebreaker[];
}

export interface Participant {
  id: string;
  tournamentId: string;
  name: string;
  familyName?: string;
  givenName?: string;
  seed?: number;
  rating?: number;
  title?: string;
  fideId?: number;
  groupId?: string;
  federation?: string;
}

export interface Match {
  id: string;
  tournamentId: string;
  round: number;
  bracket?: 'winners' | 'losers' | 'final';
  participant1Id: string | null;
  participant2Id: string | null;
  participant1Score: number | null;
  participant2Score: number | null;
  winnerId: string | null;
  status: MatchStatus;
  scheduledAt?: number;
  venue?: string;
  sets?: MatchSet[];
  isThirdPlaceMatch?: boolean;
  /// Position within the swiss-core PlannedRound (upsert key with `round`).
  slotIndex?: number;
  /// Unresolved swiss-core Slot JSON for pending participants.
  slotW?: string;
  slotB?: string;
}

export interface Group {
  id: string;
  tournamentId: string;
  name: string;
  participantIds: string[];
}

export interface Standing {
  participantId: string;
  tournamentId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  position: number;
  buchholz?: number;
  sonnebornBerger?: number;
  averageScore?: number;
  progress?: number;
}

export interface StandingSnapshot {
  id: string;
  tournamentId: string;
  label: string;
  createdAt: number;
  standings: Standing[];
}

export interface TournamentTemplate {
  id: string;
  name: string;
  description: string;
  format: TournamentFormat;
  maxParticipants: number;
  createdAt: number;
  bestOf?: BestOf;
  scoringRule?: MatchScoringRule;
  thirdPlacePlayoff?: boolean;
  tiebreakers?: Tiebreaker[];
}
