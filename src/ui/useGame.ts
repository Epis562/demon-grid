import { useCallback, useEffect, useState } from 'react';
import { boardFromId, generateBoard, type Board } from '../game/board.ts';
import type { PlayableCategory } from '../game/categories.ts';
import { newGame, type Game } from '../game/game.ts';
import { lastBoardId, loadGame, saveGame } from '../game/storage.ts';

interface Session {
  board: Board;
  game: Game;
  /** The link in the address bar didn't lead to a playable board. */
  badLink: boolean;
}

const linkedBoardId = () => location.hash.slice(1);

// Not crypto.randomUUID(), which is missing on plain http, such as when testing on a phone over Wi-Fi.
const randomSeed = () => crypto.getRandomValues(new Uint32Array(4)).join('-');

const randomBoard = (categories: PlayableCategory[]) => generateBoard(categories, randomSeed());

const resume = (board: Board): Game => loadGame(board.id) ?? newGame(board);

/** Opens the linked board, or else the last one played, or else a new one. */
function openSession(categories: PlayableCategory[]): Session {
  const linkedId = linkedBoardId();
  const linked = boardFromId(categories, linkedId);
  const board = linked ?? boardFromId(categories, lastBoardId() ?? '') ?? randomBoard(categories);
  return { board, game: resume(board), badLink: linkedId !== '' && !linked };
}

/** Holds the current game, saves it, and keeps the address bar pointing at its board. */
export function useGame(categories: PlayableCategory[]) {
  const [session, setSession] = useState(() => openSession(categories));
  const { board, game, badLink } = session;

  useEffect(() => {
    saveGame(game);
    if (linkedBoardId() !== board.id) history.replaceState(null, '', `#${board.id}`);
  }, [board, game]);

  useEffect(() => {
    const onHashChange = () => setSession(openSession(categories));
    addEventListener('hashchange', onHashChange);
    return () => removeEventListener('hashchange', onHashChange);
  }, [categories]);

  const setGame = useCallback((next: Game) => setSession((s) => ({ ...s, game: next })), []);

  const startNew = useCallback(() => {
    const next = randomBoard(categories);
    setSession({ board: next, game: resume(next), badLink: false });
  }, [categories]);

  return { board, game, badLink, setGame, startNew };
}
