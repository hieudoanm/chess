export interface SwissPlayer {
  id: number;
  name: string;
  title: string | null;
  rating: number | null;
  fide_id: number | null;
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

export interface SwissStanding {
  player: SwissPlayer;
  points: number;
  buchholz: number;
  sonneborn_berger: number;
  average: number;
  progress: number;
  rank: number;
}
