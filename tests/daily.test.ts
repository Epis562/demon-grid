import { describe, expect, it } from 'vitest';
import type { Snapshot } from '../src/data/types.ts';
import { boardFromId, isFairBoard } from '../src/game/board.ts';
import { buildCategories } from '../src/game/categories.ts';
import { addDays, boardOf, dateOf, difficultyOn, FIRST_DAY, isDaily, isDailyIndex, numberOf, pastBoards, utcDate, type Daily } from '../src/game/daily.ts';
import { DAYS_AHEAD, planDailies } from '../src/game/dailyPlanner.ts';
import { difficultyOf } from '../src/game/difficulty.ts';
import { snapshot } from './snapshot.ts';

const ids = (daily: Daily) => [...daily.rows, ...daily.columns].map((c) => c.id);
const byDate = (dailies: Daily[]) => new Map(dailies.map((d) => [d.date, d]));
const levels = new Map(snapshot.levels.map((l) => [l.id, l]));
const categories = buildCategories(snapshot);

function expectRestDays(dailies: Daily[]) {
  dailies.forEach((daily, i) => {
    const recent = new Set(dailies.slice(Math.max(0, i - 3), i).flatMap(ids));
    expect(ids(daily).filter((id) => recent.has(id))).toEqual([]);
  });
}

describe('dates', () => {
  it('turn into board numbers and back', () => {
    expect(numberOf(FIRST_DAY)).toBe(1);
    expect(dateOf(1)).toBe(FIRST_DAY);
    expect(numberOf(addDays(FIRST_DAY, -1))).toBe(0);
    for (let n = 1; n <= 800; n++) expect(numberOf(dateOf(n))).toBe(n);
  });

  it('change at 00:00 UTC', () => {
    expect(utcDate(Date.UTC(2027, 0, 1) - 1)).toBe('2026-12-31');
    expect(utcDate(Date.UTC(2027, 0, 1))).toBe('2027-01-01');
  });

  it('have a difficulty that follows the week', () => {
    // 2027-01-04 is a Monday.
    const week = Array.from({ length: 7 }, (_, i) => difficultyOn(addDays('2027-01-04', i)));
    expect(week).toEqual(['Easy', 'Easy', 'Easy', 'Medium', 'Medium', 'Medium', 'Hard']);
  });
});

describe('planDailies', () => {
  const start = dateOf(1);
  const first = planDailies(snapshot, new Map(), start);

  it('follows the rules on 60 days in a row, planned one day at a time', () => {
    const all = byDate(first);
    for (let day = 1; all.size < 60; day++) {
      const today = addDays(start, day);
      const before = new Map(all);
      for (const daily of planDailies(snapshot, all, today)) all.set(daily.date, daily);
      // With the same level data, only the new day at the end is added.
      expect(all.size).toBe(before.size + 1);
      for (const [date, daily] of before) expect(all.get(date)).toEqual(daily);
    }

    const dailies = [...all.values()];
    dailies.forEach((daily, i) => {
      expect(daily.date).toBe(addDays(start, i));
      expect(isDaily(daily, daily.date)).toBe(true);
      expect(daily.difficulty).toBe(difficultyOn(daily.date));
      expect(difficultyOf(daily.answers.map((a) => new Set(a)), levels)).toBe(daily.difficulty);
      expect(isFairBoard(boardFromId(categories, ids(daily).join('_'))!)).toBe(true);
    });
    expectRestDays(dailies);
  }, 60_000);

  it("never changes today's board, but updates and replaces later ones", () => {
    const [today, tomorrow] = first as [Daily, Daily];
    // Removing a tag from every level breaks any board that uses it.
    const tagOf = (daily: Daily) =>
      [...daily.rows, ...daily.columns].find((c) => snapshot.tags.some((t) => t.name === c.label))?.label;
    const later = first.slice(1).find((d) => tagOf(d))!;
    const removed = new Set([tagOf(today), tagOf(later)]);
    // A new level that fits the first square of tomorrow's board.
    const added = { ...levels.get(tomorrow.answers[0]![0]!)!, id: '999999999' };
    const changed: Snapshot = {
      ...snapshot,
      levels: [...snapshot.levels, added].map((l) => ({ ...l, tags: l.tags.filter((t) => !removed.has(t)) })),
    };

    const next = planDailies(changed, byDate(first), today.date);
    expect(next[0]).toBe(today);
    expect(ids(next.find((d) => d.date === later.date)!)).not.toEqual(ids(later));
    expectRestDays(next);

    const updated = planDailies({ ...snapshot, levels: [...snapshot.levels, added] }, byDate(first), today.date);
    expect(updated[0]).toBe(today);
    expect(ids(updated[1]!)).toEqual(ids(tomorrow));
    expect(updated[1]!.answers[0]).toContain('999999999');
  });

  it('replaces an upcoming board whose difficulty is wrong for its weekday', () => {
    // Boards that rest nothing, so only the difficulty can rule the moved board out.
    const wrong = first.find((d) => d.difficulty !== difficultyOn(first[1]!.date))!;
    const moved = { ...wrong, date: first[1]!.date, number: first[1]!.number };
    const next = planDailies(snapshot, new Map([[first[0]!.date, first[0]!], [moved.date, moved]]), start);
    expect(ids(next[1]!)).not.toEqual(ids(moved));
    expect(next[1]!.difficulty).toBe(difficultyOn(next[1]!.date));
  });

  it('fills a gap without repeating categories from the days around it', () => {
    const existing = byDate(first);
    existing.delete(first[4]!.date);
    const next = planDailies(snapshot, existing, start);
    expect(next).toHaveLength(DAYS_AHEAD + 1);
    expectRestDays(next);
    next.forEach((daily, i) => i !== 4 && expect(daily).toEqual(first[i]));
  });
});

it('boardOf makes the board that the file describes', () => {
  const [daily] = planDailies(snapshot, new Map(), dateOf(1)) as [Daily];
  const board = boardOf(daily);
  const generated = boardFromId(categories, board.id)!;
  expect(board.answers).toEqual(generated.answers);
  expect(board.rows.map((c) => c.label)).toEqual(generated.rows.map((c) => c.label));
});

describe('isDaily', () => {
  const [daily] = planDailies(snapshot, new Map(), dateOf(1)) as [Daily];
  const { date } = daily;

  it('accepts a saved board', () => {
    expect(isDaily(JSON.parse(JSON.stringify(daily)), date)).toBe(true);
  });

  it("accepts a difficulty that doesn't match the weekday", () => {
    const other = difficultyOn(date) === 'Hard' ? 'Easy' : 'Hard';
    expect(isDaily({ ...daily, difficulty: other }, date)).toBe(true);
  });

  it.each([
    ['nothing', null],
    ['another date', { ...daily, date: addDays(date, 1) }],
    ['the wrong number', { ...daily, number: 5 }],
    ['an unknown difficulty', { ...daily, difficulty: 'Insane' }],
    ['a missing row', { ...daily, rows: daily.rows.slice(1) }],
    ['a category without a label', { ...daily, columns: daily.columns.map((c) => ({ ...c, label: undefined })) }],
    ['a missing square', { ...daily, answers: daily.answers.slice(1) }],
    ['an empty square', { ...daily, answers: [[], ...daily.answers.slice(1)] }],
  ])('rejects %s', (_, value) => {
    expect(isDaily(value, date)).toBe(false);
  });
});

describe('the list of boards', () => {
  const item = (day: number) => ({ date: dateOf(day), difficulty: 'Easy' as const });

  it('gives the past ones, newest first', () => {
    expect(pastBoards([0, 1, 2, 3, 4, 5].map(item), dateOf(4))).toEqual([3, 2, 1].map(item));
    expect(pastBoards([item(1)], dateOf(1))).toEqual([]);
  });

  it('is only accepted when every entry is complete', () => {
    expect(isDailyIndex([item(1), item(2)])).toBe(true);
    expect(isDailyIndex([item(1), { date: 'soon', difficulty: 'Easy' }])).toBe(false);
    expect(isDailyIndex([{ ...item(1), difficulty: 'Insane' }])).toBe(false);
    expect(isDailyIndex(null)).toBe(false);
  });
});
