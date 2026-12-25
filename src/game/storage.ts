import type { Game } from './game.ts';

// Uses the game's old working title. Renaming it would lose everyone's saved games.
const KEY = 'gd-grid:games';
const MAX_GAMES = 20;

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
  return typeof game?.boardId === 'string' && typeof game.gaveUp === 'boolean' && Array.isArray(game.guesses);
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
