import { create } from 'zustand';
import type { Player, Round, Question, GamePhase } from '../types/game';

const PLAYER_COLORS = [
  '#b347ff', '#4dd9ff', '#ff4dbe', '#4dff91',
  '#ffd94d', '#ff6b4d', '#4dffee', '#ff4d6b',
];

interface GameStore {
  // Config
  players: Player[];
  totalRounds: number;
  categories: string[];

  // State
  phase: GamePhase;
  currentRound: number;
  rounds: Round[];
  currentQuestion: Question | null;
  currentCategory: string;
  questionsQueue: Question[];

  // Actions
  addPlayer: (name: string) => void;
  removePlayer: (id: string) => void;
  setTotalRounds: (n: number) => void;
  setCategories: (cats: string[]) => void;

  startGame: () => void;
  setPhase: (phase: GamePhase) => void;
  setQuestionsQueue: (questions: Question[]) => void;
  revealCurrentQuestion: () => void;
  awardPoint: (playerId: string) => void;
  skipRound: () => void;
  nextRound: () => void;
  resetGame: () => void;
}

function pickCategory(categories: string[], roundIndex: number): string {
  if (categories.length === 0) return 'Geral';
  return categories[roundIndex % categories.length];
}

export const useGameStore = create<GameStore>((set, get) => ({
  players: [],
  totalRounds: 5,
  categories: ['Geral'],
  phase: 'idle',
  currentRound: 0,
  rounds: [],
  currentQuestion: null,
  currentCategory: 'Geral',
  questionsQueue: [],

  addPlayer: (name) => {
    const { players } = get();
    if (players.length >= 8) return;
    set({
      players: [
        ...players,
        {
          id: crypto.randomUUID(),
          name: name.trim(),
          score: 0,
          color: PLAYER_COLORS[players.length % PLAYER_COLORS.length],
        },
      ],
    });
  },

  removePlayer: (id) =>
    set((s) => ({ players: s.players.filter((p) => p.id !== id) })),

  setTotalRounds: (n) => set({ totalRounds: n }),

  setCategories: (cats) =>
    set({ categories: cats.length > 0 ? cats : ['Geral'] }),

  startGame: () => {
    const { categories } = get();
    set({
      phase: 'idle',
      currentRound: 1,
      rounds: [],
      currentQuestion: null,
      questionsQueue: [],
      currentCategory: pickCategory(categories, 0),
    });
  },

  setPhase: (phase) => set({ phase }),

  setQuestionsQueue: (questions) => set({ questionsQueue: questions }),

  // Pop first question from queue and set as current
  revealCurrentQuestion: () => {
    const { questionsQueue, currentCategory } = get();
    if (questionsQueue.length === 0) return;
    const [next, ...rest] = questionsQueue;
    set({
      currentQuestion: next,
      questionsQueue: rest,
      currentCategory,
      phase: 'guessing',
    });
  },

  awardPoint: (playerId) => {
    const { players, currentRound, rounds, currentQuestion, currentCategory } = get();
    set({
      players: players.map((p) =>
        p.id === playerId ? { ...p, score: p.score + 1 } : p
      ),
      rounds: [
        ...rounds,
        { number: currentRound, question: currentQuestion!, category: currentCategory, winnerId: playerId },
      ],
      phase: 'scoring',
    });
  },

  skipRound: () => {
    const { currentRound, rounds, currentQuestion, currentCategory } = get();
    set({
      rounds: [
        ...rounds,
        { number: currentRound, question: currentQuestion!, category: currentCategory, winnerId: null },
      ],
      phase: 'scoring',
    });
  },

  nextRound: () => {
    const { currentRound, totalRounds, categories } = get();
    if (currentRound >= totalRounds) {
      set({ phase: 'finished' });
      return;
    }
    const next = currentRound + 1;
    set({
      currentRound: next,
      currentQuestion: null,
      currentCategory: pickCategory(categories, next - 1),
      phase: 'idle',
    });
  },

  resetGame: () =>
    set((s) => ({
      players: s.players.map((p) => ({ ...p, score: 0 })),
      phase: 'idle',
      currentRound: 0,
      rounds: [],
      currentQuestion: null,
      questionsQueue: [],
      currentCategory: 'Geral',
    })),
}));
