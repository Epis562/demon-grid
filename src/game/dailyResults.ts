import { CELL_COUNT } from './board.ts';
import { addDays, utcDate } from './daily.ts';
import { outcome, score, type Game } from './game.ts';

export interface DailyResult {
  game: Game;
  /** The UTC date it was finished, or null while it's still being played. */
  finishedOn: string | null;
}

/** Results by the date of their board. */
export type DailyResults = ReadonlyMap<string, DailyResult>;

export interface Stats {
  currentStreak: number;
  bestStreak: number;
  played: number;
  /** Null until a board counts. */
  averageScore: number | null;
  /** How many boards ended with each score, from 0 to 9. */
  scores: number[];
}

/**
 * The result to save after a change to a daily game. A finished result is final, so reopening the board later,
 * or in a tab that still shows it unfinished, can't change when it was finished.
 */
export function updateResult(earlier: DailyResult | undefined, game: Game, now: number): DailyResult {
  if (earlier && earlier.finishedOn !== null && earlier.game.boardId === game.boardId) return earlier;
  return { game, finishedOn: outcome(game) === 'playing' ? null : utcDate(now) };
}

/** Whether a result counts for the streak and stats: finished on its day, with at least one guess. */
export const counts = (date: string, { game, finishedOn }: DailyResult): boolean =>
  finishedOn === date && outcome(game) !== 'playing' && game.guesses.length > 0;

/** Today's board only affects the current streak once it's finished, so an unfinished one doesn't break it. */
export function statsOf(results: DailyResults, today: string): Stats {
  const counted = new Map([...results].filter(([date, result]) => counts(date, result)));

  const scores = Array.from({ length: CELL_COUNT + 1 }, () => 0);
  let total = 0;
  for (const { game } of counted.values()) {
    scores[score(game)]!++;
    total += score(game);
  }

  /** The number of days in a row that count, ending on this date. */
  const streakTo = (date: string): number => {
    let days = 0;
    while (counted.has(addDays(date, -days))) days++;
    return days;
  };
  const lastDays = [...counted.keys()].filter((date) => !counted.has(addDays(date, 1)));

  return {
    currentStreak: streakTo(counted.has(today) ? today : addDays(today, -1)),
    bestStreak: Math.max(0, ...lastDays.map(streakTo)),
    played: counted.size,
    averageScore: counted.size > 0 ? total / counted.size : null,
    scores,
  };
}
