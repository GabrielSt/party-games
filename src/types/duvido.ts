export interface DuvidoTeam {
  id: string;
  name: string;
  color: string;
  player1: string;
  player2: string;
  score: number;
}

export interface DuvidoTheme {
  categoria: string;
  dica: string;
  respostas: string[]; // valid answers, shown at end for validation
}

/**
 * Phases of a Duvido game round:
 *
 * loading    → AI is generating all themes
 * preparing  → Partner must look away; show theme to reader
 * auction    → Bidding phase (bid counter + DUVIDAR button)
 * countdown  → 60s timer for the challenged partner
 * result     → Host decides success or fail
 * scoring    → Show round result + scores
 * finished   → Game over
 */
export type DuvidoPhase =
  | 'loading'
  | 'preparing'
  | 'auction'
  | 'countdown'
  | 'result'
  | 'scoring'
  | 'finished';

export interface DuvidoRound {
  number: number;
  theme: DuvidoTheme;
  finalBid: number;
  bidTeamId: string;
  speakerName: string;
  doubtTeamId: string;
  success: boolean;
  winnerId: string;
}
