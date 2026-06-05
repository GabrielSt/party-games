import { create } from 'zustand';
import type { DuvidoTeam, DuvidoTheme, DuvidoPhase, DuvidoRound } from '../types/duvido';
import { saveUsedTheme } from '../utils/usedTopics';

const TEAM_COLORS = [
  '#b347ff', '#4dd9ff', '#ff4dbe', '#4dff91', '#ffd94d', '#ff6b4d',
];

/** For a given round and team, returns which player speaks (0=player1, 1=player2).
 *  Alternates every round so both players get a turn. */
function speakerIdx(roundNumber: number): 0 | 1 {
  return ((roundNumber - 1) % 2) as 0 | 1;
}

function getSpeakerName(team: DuvidoTeam, roundNumber: number): string {
  return speakerIdx(roundNumber) === 0 ? team.player1 : team.player2;
}

function getReaderName(team: DuvidoTeam, roundNumber: number): string {
  return speakerIdx(roundNumber) === 0 ? team.player2 : team.player1;
}

/** Which team reads this round (rotates through teams). */
function getReadingTeamIdx(teams: DuvidoTeam[], roundNumber: number): number {
  return (roundNumber - 1) % teams.length;
}

interface DuvidoStore {
  // Config
  teams: DuvidoTeam[];
  totalRounds: number;
  categories: string[];

  // Runtime state
  phase: DuvidoPhase;
  currentRound: number;
  themesQueue: DuvidoTheme[];
  currentTheme: DuvidoTheme | null;

  // Auction state
  currentBid: number;
  activeBidTeamId: string | null; // team currently holding the bid

  // Challenge state
  doubtTeamId: string | null;
  challengeSuccess: boolean | null;

  // History
  rounds: DuvidoRound[];

  // ── Config actions ──────────────────────────────────────
  addTeam: (player1: string, player2: string, customName?: string) => void;
  removeTeam: (id: string) => void;
  setTotalRounds: (n: number) => void;
  setCategories: (cats: string[]) => void;

  // ── Game flow actions ───────────────────────────────────
  startGame: () => void;
  setPhase: (p: DuvidoPhase) => void;
  setThemesQueue: (themes: DuvidoTheme[]) => void;

  /** Begin a round: pop theme from queue, set to preparing phase. */
  beginRound: () => void;

  /** Replace the current theme in-place (used by Regenerar button). */
  replaceCurrentTheme: (theme: DuvidoTheme) => void;

  // Auction
  setBid: (n: number) => void;
  increaseBid: () => void;
  decreaseBid: () => void;
  setActiveBidTeam: (teamId: string) => void;

  /** Call when a team doubts. Moves to countdown phase. */
  startChallenge: (doubtTeamId: string) => void;

  /** Host decision after 60s. */
  resolveChallenge: (success: boolean) => void;

  nextRound: () => void;
  resetGame: () => void;

  // ── Computed helpers ────────────────────────────────────
  getReadingTeam: () => DuvidoTeam | null;
  getReaderName: () => string;
  getSpeakerName: (teamId: string) => string;
}

export const useDuvidoStore = create<DuvidoStore>((set, get) => ({
  teams: [],
  totalRounds: 5,
  categories: ['Geral'],
  phase: 'loading',
  currentRound: 0,
  themesQueue: [],
  currentTheme: null,
  currentBid: 5,
  activeBidTeamId: null,
  doubtTeamId: null,
  challengeSuccess: null,
  rounds: [],

  // ── Config ──────────────────────────────────────────────

  addTeam: (player1, player2, customName) => {
    const { teams } = get();
    if (teams.length >= 6) return;
    const idx = teams.length;
    set({
      teams: [
        ...teams,
        {
          id: crypto.randomUUID(),
          name: customName?.trim() || `Dupla ${idx + 1}`,
          color: TEAM_COLORS[idx % TEAM_COLORS.length],
          player1: player1.trim(),
          player2: player2.trim(),
          score: 0,
        },
      ],
    });
  },

  removeTeam: (id) =>
    set((s) => ({
      teams: s.teams
        .filter((t) => t.id !== id)
        .map((t, i) => ({ ...t, color: TEAM_COLORS[i % TEAM_COLORS.length] })),
    })),

  setTotalRounds: (n) => set({ totalRounds: n }),

  setCategories: (cats) =>
    set({ categories: cats.length > 0 ? cats : ['Geral'] }),

  // ── Game flow ────────────────────────────────────────────

  startGame: () =>
    set({
      phase: 'loading',
      currentRound: 1,
      rounds: [],
      currentTheme: null,
      themesQueue: [],
      currentBid: 5,
      activeBidTeamId: null,
      doubtTeamId: null,
      challengeSuccess: null,
    }),

  setPhase: (p) => set({ phase: p }),

  setThemesQueue: (themes) => set({ themesQueue: themes }),

  beginRound: () => {
    const { themesQueue } = get();
    if (themesQueue.length === 0) return;
    const [next, ...rest] = themesQueue;
    set({
      currentTheme: next,
      themesQueue: rest,
      phase: 'preparing',
      currentBid: 5,
      activeBidTeamId: null,
      doubtTeamId: null,
      challengeSuccess: null,
    });
  },

  replaceCurrentTheme: (theme) => set({ currentTheme: theme }),

  setBid: (n) => set({ currentBid: Math.max(1, n) }),
  increaseBid: () => set((s) => ({ currentBid: s.currentBid + 1 })),
  decreaseBid: () => set((s) => ({ currentBid: Math.max(1, s.currentBid - 1) })),

  setActiveBidTeam: (teamId) => set({ activeBidTeamId: teamId }),

  startChallenge: (doubtTeamId) =>
    set({ doubtTeamId, phase: 'countdown' }),

  resolveChallenge: (success) => {
    const {
      teams, currentRound, currentTheme, currentBid,
      activeBidTeamId, doubtTeamId,
    } = get();

    if (currentTheme) saveUsedTheme(currentTheme.categoria);

    // Winner: if success → bidding team wins; if fail → doubting team wins
    const winnerId = success
      ? (activeBidTeamId ?? '')
      : (doubtTeamId ?? '');

    const updatedTeams = teams.map((t) =>
      t.id === winnerId ? { ...t, score: t.score + 1 } : t
    );

    const bidTeam = teams.find((t) => t.id === activeBidTeamId);
    const speakerName = bidTeam ? getSpeakerName(bidTeam, currentRound) : '?';

    const round: DuvidoRound = {
      number: currentRound,
      theme: currentTheme!,
      finalBid: currentBid,
      bidTeamId: activeBidTeamId ?? '',
      speakerName,
      doubtTeamId: doubtTeamId ?? '',
      success,
      winnerId,
    };

    set({
      teams: updatedTeams,
      challengeSuccess: success,
      rounds: [...get().rounds, round],
      phase: 'scoring',
    });
  },

  nextRound: () => {
    const { currentRound, totalRounds } = get();
    if (currentRound >= totalRounds) {
      set({ phase: 'finished' });
      return;
    }
    set({ currentRound: currentRound + 1 });
    get().beginRound();
  },

  resetGame: () =>
    set((s) => ({
      teams: s.teams.map((t) => ({ ...t, score: 0 })),
      phase: 'loading',
      currentRound: 0,
      rounds: [],
      currentTheme: null,
      themesQueue: [],
      currentBid: 5,
      activeBidTeamId: null,
      doubtTeamId: null,
      challengeSuccess: null,
    })),

  // ── Computed ─────────────────────────────────────────────

  getReadingTeam: () => {
    const { teams, currentRound } = get();
    if (teams.length === 0) return null;
    return teams[getReadingTeamIdx(teams, currentRound)];
  },

  getReaderName: () => {
    const { currentRound } = get();
    const team = get().getReadingTeam();
    if (!team) return '';
    return getReaderName(team, currentRound);
  },

  getSpeakerName: (teamId: string) => {
    const { teams, currentRound } = get();
    const team = teams.find((t) => t.id === teamId);
    if (!team) return '?';
    return getSpeakerName(team, currentRound);
  },
}));
