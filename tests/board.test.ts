import { describe, expect, it } from 'vitest';
import { boardFromId, canBeFilled, generateBoard, MIN_LEVELS } from '../src/game/board.ts';
import { buildCategories, NLW_GROUPS } from '../src/game/categories.ts';
import { snapshot } from './snapshot.ts';

const categories = buildCategories(snapshot);
const levels = new Map(snapshot.levels.map((l) => [l.id, l]));
const exclusive = ['Version', 'Length', 'Position', 'Enjoyment', 'Records', 'NLW tier', 'Name'];

describe('categories', () => {
  it('have unique, link-safe IDs and only main-list levels', () => {
    expect(new Set(categories.map((c) => c.id)).size).toBe(categories.length);
    for (const c of categories) {
      expect(c.id).toMatch(/^[a-z0-9.-]+$/);
      for (const id of c.levelIds) expect(levels.get(id)!.legacy).toBe(false);
    }
  });

  it('never match missing data', () => {
    const blank = { ...snapshot.levels[0]!, enjoyment: null, nlwTier: null, records: null };
    const rated = categories.filter((c) => ['Enjoyment', 'Records', 'NLW tier'].includes(c.group));
    expect(rated.length).toBeGreaterThan(0);
    expect(rated.some((c) => c.matches(blank))).toBe(false);
  });
});

it('puts every NLW tier in one group, except the one left out', () => {
  const grouped = NLW_GROUPS.flatMap((g) => g.tiers);
  const inData = new Set(snapshot.levels.map((l) => l.nlwTier).filter((t) => t !== null));
  expect(new Set(grouped).size).toBe(grouped.length);
  expect([...inData].filter((t) => !grouped.includes(t))).toEqual(['Fuck']);
  expect(grouped.filter((t) => !inData.has(t))).toEqual([]);
});

describe('generateBoard', () => {
  it('follows the rules on 1,000 boards', () => {
    for (let i = 0; i < 1000; i++) {
      const { rows, columns, answers } = generateBoard(categories, `seed-${i}`);
      const all = [...rows, ...columns];
      expect(new Set(all).size).toBe(6);
      for (const c of all) expect(c.levelIds.size).toBeGreaterThanOrEqual(MIN_LEVELS);
      for (const c of all) expect(all.filter((o) => o.group === c.group).length).toBeLessThanOrEqual(2);
      rows.forEach((row, r) =>
        columns.forEach((column, c) => {
          if (row.group === column.group) expect(exclusive).not.toContain(row.group);
          expect([row.group, column.group].sort()).not.toEqual(['NLW tier', 'Position']);
          const cell = answers[r * 3 + c]!;
          expect(cell.size).toBeGreaterThanOrEqual(10);
          expect(cell.size).toBeLessThanOrEqual(300);
          expect(cell.size).toBeLessThanOrEqual(0.9 * Math.min(row.levelIds.size, column.levelIds.size));
          for (const id of cell) {
            expect(row.matches(levels.get(id)!) && column.matches(levels.get(id)!)).toBe(true);
          }
        }),
      );
      expect(canBeFilled(answers)).toBe(true);
    }
  }, 60_000);

  it('repeats for the same seed and varies between seeds', () => {
    expect(generateBoard(categories, 'a').id).toBe(generateBoard(categories, 'a').id);
    expect(new Set(Array.from({ length: 200 }, (_, i) => generateBoard(categories, `v${i}`).id)).size).toBe(200);
  });
});

describe('a category that drops to 39 levels', () => {
  const tagIds = new Set(categories.filter((c) => snapshot.tags.some((t) => t.name === c.label)).map((c) => c.id));
  const seeds = Array.from({ length: 300 }, (_, i) => `small-${i}`);
  const uses = (board: { id: string }, id: string) => board.id.split('_').includes(id);

  const board = seeds
    .map((seed) => generateBoard(categories, seed))
    .find((b) => b.rows.some((c) => tagIds.has(c.id)))!;
  const row = board.rows.findIndex((c) => tagIds.has(c.id));
  const category = board.rows[row]!;

  // Keeps nine answers in each of its squares, so the board can still be filled.
  const answers = board.answers.slice(row * 3, row * 3 + 3).flatMap((cell) => [...cell].slice(0, 9));
  const kept = new Set([...new Set([...answers, ...category.levelIds])].slice(0, MIN_LEVELS - 1));
  const shrunk = buildCategories({
    ...snapshot,
    levels: snapshot.levels.map((l) =>
      kept.has(l.id) ? l : { ...l, tags: l.tags.filter((t) => t !== category.label) },
    ),
  });

  it('still opens from a link', () => {
    expect(shrunk.find((c) => c.id === category.id)!.levelIds.size).toBe(39);
    expect(boardFromId(shrunk, board.id)?.id).toBe(board.id);
  });

  it('is never used by the generator', () => {
    expect(seeds.some((seed) => uses(generateBoard(categories, seed), category.id))).toBe(true);
    expect(seeds.some((seed) => uses(generateBoard(shrunk, seed), category.id))).toBe(false);
  });
});

describe('canBeFilled', () => {
  it('needs a different level for every square', () => {
    expect(canBeFilled([new Set(['a', 'b']), new Set(['a'])])).toBe(true);
    expect(canBeFilled([new Set(['a', 'b']), new Set(['a', 'b']), new Set(['a', 'b'])])).toBe(false);
  });
});

describe('boardFromId', () => {
  it('rebuilds a generated board', () => {
    const board = generateBoard(categories, 'link');
    expect(boardFromId(categories, board.id)).toEqual(board);
  });

  it('rejects broken and impossible boards', () => {
    expect(boardFromId(categories, '')).toBeNull();
    expect(boardFromId(categories, 'wave_ship_cube')).toBeNull();
    expect(boardFromId(categories, 'wave_ship_cube_timings_memory_nope')).toBeNull();
    expect(boardFromId(categories, '2.1_ship_cube_2.2_memory_timings')).toBeNull();
  });
});
