import type { Level } from '../data/types.ts';
import { CELL_COUNT, SIZE, type Board } from './board.ts';

export const MAX_GUESSES = 9;

export interface Guess {
  cell: number;
  levelId: string;
  /** Kept so a saved game still displays if the level later leaves the list. */
  levelName: string;
  correct: boolean;
}

export interface Game {
  boardId: string;
  guesses: Guess[];
  gaveUp: boolean;
}

export type Outcome = 'playing' | 'complete' | 'out-of-guesses' | 'gave-up';

export type Blocked = 'used' | 'tried';

export const newGame = (board: Board): Game => ({ boardId: board.id, guesses: [], gaveUp: false });

export const guessesLeft = (game: Game): number => MAX_GUESSES - game.guesses.length;

export const score = (game: Game): number => game.guesses.filter((g) => g.correct).length;

export const solvedBy = (game: Game, cell: number): Guess | undefined =>
  game.guesses.find((g) => g.cell === cell && g.correct);

export function outcome(game: Game): Outcome {
  if (score(game) === CELL_COUNT) return 'complete';
  if (game.gaveUp) return 'gave-up';
  return guessesLeft(game) <= 0 ? 'out-of-guesses' : 'playing';
}

/** Why a level can't be guessed in a square: already placed on the board, or already wrong there. */
export function blockedReason(game: Game, cell: number, levelId: string): Blocked | null {
  const earlier = game.guesses.filter((g) => g.levelId === levelId);
  if (earlier.some((g) => g.correct)) return 'used';
  return earlier.some((g) => g.cell === cell) ? 'tried' : null;
}

/** Applies a guess. Guesses that aren't allowed return the same game and cost nothing. */
export function guess(game: Game, board: Board, cell: number, level: Level): Game {
  const answers = board.answers[cell];
  if (!answers || outcome(game) !== 'playing' || solvedBy(game, cell) || blockedReason(game, cell, level.id)) {
    return game;
  }
  const result: Guess = { cell, levelId: level.id, levelName: level.name, correct: answers.has(level.id) };
  return { ...game, guesses: [...game.guesses, result] };
}

export const giveUp = (game: Game): Game => (outcome(game) === 'playing' ? { ...game, gaveUp: true } : game);

/** Daily boards have a number, and random ones don't. */
export function shareText(game: Game, url: string, dailyNumber?: number): string {
  const squares = Array.from({ length: CELL_COUNT }, (_, cell) => (solvedBy(game, cell) ? '🟩' : '⬛'));
  const lines = Array.from({ length: SIZE }, (_, row) => squares.slice(row * SIZE, (row + 1) * SIZE).join(''));
  const title = dailyNumber === undefined ? 'Demon Grid' : `Demon Grid #${dailyNumber}`;
  return [`${title} ${score(game)}/${CELL_COUNT}`, ...lines, url].join('\n');
}
