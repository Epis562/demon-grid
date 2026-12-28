import { CELL_COUNT } from './board.ts';
import { updateResult, type DailyResult, type DailyResults } from './dailyResults.ts';
import { MAX_GUESSES, type Game, type Guess } from './game.ts';

// Uses the game's old working title. Renaming it would lose everyone's saved games.
const KEY = 'gd-grid:games';
const MAX_GAMES = 20;
/** Dailies are kept apart and never dropped, because the streak and stats are worked out from them. */
const DAILY_KEY = 'demon-grid:dailies';

/** Most recently played first. */
function readGames(): Game[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter(isGame) : [];
  } catch {
    return []; // Storage is blocked or damaged: play without saved games.
  }
}

function isGame(value: unknown): value is Game {
  const game = value as Game | null;
  return (
    typeof game?.boardId === 'string' &&
    typeof game.gaveUp === 'boolean' &&
    Array.isArray(game.guesses) &&
    game.guesses.length <= MAX_GUESSES &&
    game.guesses.every(isGuess)
  );
}

function isGuess(value: unknown): value is Guess {
  const guess = value as Guess | null;
  return (
    Number.isInteger(guess?.cell) &&
    guess!.cell >= 0 &&
    guess!.cell < CELL_COUNT &&
    typeof guess!.levelId === 'string' &&
    typeof guess!.levelName === 'string' &&
    typeof guess!.correct === 'boolean'
  );
}

export const loadGame = (boardId: string): Game | undefined => readGames().find((g) => g.boardId === boardId);

export const lastBoardId = (): string | undefined => readGames()[0]?.boardId;

export function saveGame(game: Game): void {
  const others = readGames().filter((g) => g.boardId !== game.boardId);
  try {
    localStorage.setItem(KEY, JSON.stringify([game, ...others].slice(0, MAX_GAMES)));
  } catch {
    // Storage is full or blocked. The current game still works.
  }
}

const isDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

function isResult(value: unknown): value is DailyResult {
  const result = value as DailyResult | null;
  return isGame(result?.game) && (result!.finishedOn === null || isDate(result!.finishedOn));
}

/** Every saved daily. Damaged entries are left out, and the rest are kept. */
export function loadDailyResults(): DailyResults {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(DAILY_KEY) ?? '{}');
    const entries: [string, unknown][] = typeof saved === 'object' && saved !== null ? Object.entries(saved) : [];
    return new Map(entries.filter((entry): entry is [string, DailyResult] => isDate(entry[0]) && isResult(entry[1])));
  } catch {
    return new Map();
  }
}

/** The saved game for a daily, unless it was played on a different board. */
export function loadDailyGame(date: string, boardId: string): Game | undefined {
  const game = loadDailyResults().get(date)?.game;
  return game?.boardId === boardId ? game : undefined;
}

export function saveDailyGame(date: string, game: Game, now = Date.now()): void {
  const results = loadDailyResults();
  const updated = new Map(results).set(date, updateResult(results.get(date), game, now));
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify(Object.fromEntries(updated)));
  } catch {
    // Storage is full or blocked. The current game still works.
  }
}
