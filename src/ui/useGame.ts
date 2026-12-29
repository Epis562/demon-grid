import { useCallback, useEffect, useRef, useState } from 'react';
import { loadDaily } from '../data/load.ts';
import { boardFromId, generateBoard, type Board } from '../game/board.ts';
import type { PlayableCategory } from '../game/categories.ts';
import { boardOf, utcDate, type Daily } from '../game/daily.ts';
import { newGame, type Game } from '../game/game.ts';
import { dailyCode, parseLink, type Link } from '../game/links.ts';
import { lastBoardId, loadDailyGame, loadGame, saveDailyGame, saveGame } from '../game/storage.ts';

export interface Session {
  /** Null on a random board. */
  daily: Daily | null;
  /** The daily was already over when it was opened, unlike one that was left open past 00:00 UTC. */
  openedLate: boolean;
  board: Board;
  game: Game;
  /** Set when the link in the address bar led somewhere else. Gone after the next guess. */
  notice: string | null;
}

export type View =
  | { status: 'loading'; mode: Mode }
  | { status: 'failed'; mode: 'daily'; date: string }
  | { status: 'ready'; mode: Mode; session: Session };

export type Mode = 'daily' | 'unlimited';

const NOTICES = {
  'not-out-yet': 'That board isn’t out yet, so here’s today’s.',
  unknown: 'That link doesn’t lead to a board, so here’s today’s.',
};

const today = () => utcDate(Date.now());

// Not crypto.randomUUID(), which is missing on plain http, such as when testing on a phone over Wi-Fi.
const randomSeed = () => crypto.getRandomValues(new Uint32Array(4)).join('-');

const linkInAddress = (): Link => parseLink(location.hash.slice(1), today());

/** Puts a code after the # in the address bar, or removes it. `push` lets the back button return from there. */
function setAddress(code: string, push = false): void {
  if (location.hash === (code && `#${code}`) && !location.href.endsWith('#')) return;
  const url = code ? `#${code}` : location.pathname + location.search;
  if (push) history.pushState(null, '', url);
  else history.replaceState(null, '', url);
}

/** Opens the board in the address bar, saves its game, and switches between boards. */
export function useGame(categories: PlayableCategory[]) {
  const [view, setView] = useState<View>({ status: 'loading', mode: linkInAddress().type === 'daily' ? 'daily' : 'unlimited' });
  /** Goes up each time a board is opened, so that a daily that loads too late is ignored. */
  const opened = useRef(0);

  const showRandom = useCallback((board: Board, notice: string | null, push = false) => {
    opened.current++;
    const game = loadGame(board.id) ?? newGame(board);
    // Even without a guess, so that Unlimited comes back to this board.
    saveGame(game);
    setAddress(board.id, push);
    setView({ status: 'ready', mode: 'unlimited', session: { daily: null, openedLate: false, board, game, notice } });
  }, []);

  const showDaily = useCallback(async (date: string, notice: string | null, push = false) => {
    const turn = ++opened.current;
    // Today's board has no code, so a bookmark always opens the current day.
    setAddress(date === today() ? '' : dailyCode(date), push);
    setView({ status: 'loading', mode: 'daily' });
    let next: View;
    try {
      const daily = await loadDaily(date);
      const board = boardOf(daily);
      const game = loadDailyGame(date, board.id) ?? newGame(board);
      next = { status: 'ready', mode: 'daily', session: { daily, openedLate: date < today(), board, game, notice } };
    } catch (error) {
      console.error(error);
      next = { status: 'failed', mode: 'daily', date };
    }
    if (turn === opened.current) setView(next);
  }, []);

  const newBoard = useCallback(() => showRandom(generateBoard(categories, randomSeed()), null), [categories, showRandom]);

  /** Opens the last random board played, or else a new one. */
  const openUnlimited = useCallback(
    (notice: string | null = null, push = true) => {
      const last = boardFromId(categories, lastBoardId() ?? '');
      showRandom(last ?? generateBoard(categories, randomSeed()), notice, push);
    },
    [categories, showRandom],
  );

  const openToday = useCallback(() => void showDaily(today(), null, true), [showDaily]);

  useEffect(() => {
    const openLink = () => {
      const link = linkInAddress();
      if (link.type === 'daily') {
        void showDaily(link.date, link.problem ? NOTICES[link.problem] : null);
        return;
      }
      const board = boardFromId(categories, link.boardId);
      if (board) showRandom(board, null);
      else openUnlimited('That link doesn’t lead to a playable board, so here’s another one.', false);
    };
    openLink();
    addEventListener('hashchange', openLink);
    return () => removeEventListener('hashchange', openLink);
  }, [categories, openUnlimited, showDaily, showRandom]);

  const setGame = (game: Game) => {
    if (view.status !== 'ready') return;
    const { session } = view;
    // Saved before rendering, because the streak is read from the saved games.
    if (session.daily) saveDailyGame(session.daily.date, game);
    else saveGame(game);
    setView({ ...view, session: { ...session, game, notice: null } });
  };

  const retry = (date: string) => void showDaily(date, null);

  return { view, setGame, newBoard, openToday, openUnlimited: () => openUnlimited(), retry };
}
