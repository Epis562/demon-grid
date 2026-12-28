import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Level } from '../src/data/types.ts';
import { addDays } from '../src/game/daily.ts';
import { statsOf, type DailyResult } from '../src/game/dailyResults.ts';
import { giveUp, type Game } from '../src/game/game.ts';
import { levelsForBoard } from '../src/game/search.ts';
import { loadDailyGame, loadDailyResults, loadGame, saveDailyGame, saveGame } from '../src/game/storage.ts';

const DAY = '2027-01-05';
const NEXT = '2027-01-06';
const midnight = Date.parse(NEXT);

/** A game with some right guesses and then some wrong ones. */
const game = (right: number, wrong = 0, boardId = 'board'): Game => ({
  boardId,
  gaveUp: false,
  guesses: Array.from({ length: right + wrong }, (_, i) => ({
    cell: i,
    levelId: `${i}`,
    levelName: `Level ${i}`,
    correct: i < right,
  })),
});
const finished = (right: number) => game(right, 9 - right);
const onTime = (date: string, right = 5): [string, DailyResult] => [date, { game: finished(right), finishedOn: date }];
const stats = (today = DAY) => statsOf(loadDailyResults(), today);

const stored = new Map<string, string>();
const KEY = 'demon-grid:dailies';

beforeEach(() => {
  stored.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
  });
});

describe('what counts', () => {
  it('a board finished just before 00:00 UTC, but not at or after it', () => {
    saveDailyGame(DAY, finished(6), midnight - 1);
    expect(stats()).toMatchObject({ played: 1, currentStreak: 1, averageScore: 6 });

    stored.clear();
    saveDailyGame(DAY, finished(6), midnight);
    expect(stats()).toMatchObject({ played: 0, currentStreak: 0, averageScore: null });
    expect(loadDailyGame(DAY, 'board')).toEqual(finished(6));
  });

  it('a board started on its day but finished after it does not', () => {
    saveDailyGame(DAY, game(3), midnight - 1);
    saveDailyGame(DAY, finished(3), midnight + 1);
    expect(stats(NEXT).played).toBe(0);
  });

  it('giving up counts only after a guess', () => {
    saveDailyGame(DAY, giveUp(game(0)), midnight - 1);
    expect(stats()).toMatchObject({ played: 0, currentStreak: 0 });

    stored.clear();
    saveDailyGame(DAY, giveUp(game(0, 1)), midnight - 1);
    expect(stats()).toMatchObject({ played: 1, currentStreak: 1, averageScore: 0 });
  });

  it('an unfinished board does not', () => {
    saveDailyGame(DAY, game(4), midnight - 1);
    expect(stats().played).toBe(0);
  });
});

describe('streaks', () => {
  const days = (from: string, count: number) => Array.from({ length: count }, (_, i) => onTime(addDays(from, i)));

  it("aren't broken by today's board until the day is over", () => {
    const results = new Map(days(addDays(DAY, -3), 3));
    expect(statsOf(results, DAY).currentStreak).toBe(3);
    expect(statsOf(new Map([...results, [DAY, { game: game(2), finishedOn: null }]]), DAY).currentStreak).toBe(3);
    expect(statsOf(new Map([...results, onTime(DAY)]), DAY).currentStreak).toBe(4);
    expect(statsOf(results, NEXT)).toMatchObject({ currentStreak: 0, bestStreak: 3 });
  });

  it('restart after a missed day, and keep the best one', () => {
    // Four days across a new year, a missed day, then two days.
    const results = new Map([...days('2026-12-29', 4), ...days('2027-01-03', 2)]);
    expect(statsOf(results, '2027-01-04')).toMatchObject({ currentStreak: 2, bestStreak: 4, played: 6 });
  });

  it("can't be repaired by playing the missed board later", () => {
    const late: [string, DailyResult] = [DAY, { game: finished(9), finishedOn: NEXT }];
    const results = new Map([onTime(addDays(DAY, -1)), late, onTime(NEXT)]);
    expect(statsOf(results, NEXT)).toMatchObject({ currentStreak: 1, bestStreak: 1, played: 2 });
  });
});

it('works out the average and the score chart', () => {
  const results = new Map([onTime('2027-01-01', 0), onTime('2027-01-02', 9), onTime('2027-01-05', 9)]);
  expect(statsOf(results, DAY)).toEqual({
    currentStreak: 1,
    bestStreak: 2,
    played: 3,
    averageScore: 6,
    scores: [1, 0, 0, 0, 0, 0, 0, 0, 0, 2],
  });
});

describe('saving', () => {
  it('never changes a finished result', () => {
    saveDailyGame(DAY, finished(7), midnight - 1);
    saveDailyGame(DAY, finished(7), midnight + 1); // Reopened the next day.
    saveDailyGame(DAY, game(1), midnight - 1); // An old tab.
    expect(loadDailyResults().get(DAY)).toEqual({ game: finished(7), finishedOn: DAY });
  });

  it('keeps every daily, apart from random games', () => {
    for (let i = 0; i < 100; i++) {
      const date = addDays(DAY, i);
      saveDailyGame(date, finished(5), Date.parse(date));
      saveGame(game(1, 0, `random-${i}`));
    }
    expect(stats(addDays(DAY, 99))).toMatchObject({ played: 100, currentStreak: 100 });
  });

  it("doesn't open a game from a different board", () => {
    saveDailyGame(DAY, game(2), midnight - 1);
    expect(loadDailyGame(DAY, 'board')).toEqual(game(2));
    expect(loadDailyGame(DAY, 'other')).toBeUndefined();
  });

  it.each(['{', 'null', '5', '"text"', '[1]'])('treats damaged data as empty: %s', (text) => {
    stored.set(KEY, text);
    expect(loadDailyResults().size).toBe(0);
    saveDailyGame(DAY, finished(5), midnight - 1);
    expect(stats().played).toBe(1);
  });

  it('drops damaged results and keeps the rest', () => {
    const good = { game: finished(5), finishedOn: DAY };
    stored.set(
      KEY,
      JSON.stringify({
        [DAY]: good,
        [NEXT]: null,
        nonsense: good,
        '2027-01-07': { ...good, finishedOn: 5 },
        '2027-01-08': { ...good, game: { ...good.game, guesses: [null] } },
        '2027-01-09': { ...good, game: game(10) },
      }),
    );
    expect([...loadDailyResults().keys()]).toEqual([DAY]);
  });

  it('drops damaged random games and keeps the rest', () => {
    stored.set('gd-grid:games', JSON.stringify([{ boardId: 'bad', gaveUp: false, guesses: [null] }, game(2)]));
    expect(loadGame('bad')).toBeUndefined();
    expect(loadGame('board')).toEqual(game(2));
  });

  it('still works when storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
    expect(() => saveDailyGame(DAY, finished(5))).not.toThrow();
    expect(stats().played).toBe(0);
  });
});

it('includes answers that have moved to the legacy list, but no other legacy levels', () => {
  const level = (id: string, legacy: boolean) => ({ id, legacy }) as Level;
  const levels = [level('main', false), level('moved', true), level('old', true)];
  expect(levelsForBoard(levels, [new Set(['main']), new Set(['moved'])]).map((l) => l.id)).toEqual(['main', 'moved']);
});
