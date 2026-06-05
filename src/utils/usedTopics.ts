/**
 * Tracks topics/themes already played so the AI can avoid repeating them
 * across different game sessions. Persisted in localStorage.
 *
 * Keeps the last MAX_ITEMS entries — older ones are dropped to keep the
 * list lean and allow the same topic to reappear after a long time.
 */

const PALPITE_KEY = 'party-games:used-questions';
const DUVIDO_KEY = 'party-games:used-themes';
const MAX_ITEMS = 50;

function readList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeList(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(-MAX_ITEMS)));
  } catch {
    // localStorage can be unavailable (private mode, storage full, etc.)
  }
}

// ── Palpite ──────────────────────────────────────────────

export function getUsedQuestions(): string[] {
  return readList(PALPITE_KEY);
}

/** Call after a question is actually played (not just generated). */
export function saveUsedQuestion(pergunta: string) {
  const list = readList(PALPITE_KEY);
  if (!list.includes(pergunta)) writeList(PALPITE_KEY, [...list, pergunta]);
}

// ── Duvido ───────────────────────────────────────────────

export function getUsedThemes(): string[] {
  return readList(DUVIDO_KEY);
}

/** Call after a theme is actually played. */
export function saveUsedTheme(categoria: string) {
  const list = readList(DUVIDO_KEY);
  if (!list.includes(categoria)) writeList(DUVIDO_KEY, [...list, categoria]);
}
