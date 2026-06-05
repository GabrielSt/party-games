export interface Player {
  id: string;
  name: string;
  score: number;
  color: string;
}

export interface Question {
  contexto: string;
  pergunta: string;
  resposta: number;
  unidade: string;
}

export type GamePhase =
  | 'idle'
  | 'generating'
  | 'guessing'
  | 'revealing'
  | 'scoring'
  | 'finished';

export type Category =
  | 'Animais'
  | 'Música'
  | 'Esportes'
  | 'Geografia'
  | 'Gastronomia'
  | 'História'
  | 'Ciência'
  | 'Cinema'
  | 'Geral';

export interface Round {
  number: number;
  question: Question;
  category: Category | string;
  winnerId: string | null;
}

export interface GameConfig {
  players: Player[];
  totalRounds: number;
  categories: string[];
}
