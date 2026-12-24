import { describe, expect, it } from 'vitest';
import { boardFromId, canBeFilled, generateBoard } from '../src/game/board.ts';
import { buildCategories } from '../src/game/categories.ts';
import { snapshot } from './snapshot.ts';

const categories = buildCategories(snapshot);
const levels = new Map(snapshot.levels.map((l) => [l.id, l]));
const exclusive = ['Version', 'Length', 'Position', 'Enjoyment', 'NLW tier', 'Name'];

describe('categories', () => {
  it('have unique, link-safe IDs and at least 40 main-list levels', () => {
    expect(new Set(categories.map((c) => c.id)).size).toBe(categories.length);
    for (const c of categories) {
      expect(c.id).toMatch(/^[a-z0-9.-]+$/);
      expect(c.levelIds.size).toBeGreaterThanOrEqual(40);
      for (const id of c.levelIds) expect(levels.get(id)!.legacy).toBe(false);
    }
  });

  it('never match missing data', () => {
    const blank = { ...snapshot.levels[0]!, enjoyment: null, nlwTier: null };
    const rated = categories.filter((c) => ['Enjoyment', 'NLW tier'].includes(c.group));
    expect(rated.length).toBeGreaterThan(0);
    expect(rated.some((c) => c.matches(blank))).toBe(false);
  });
});

describe('generateBoard', () => {
  it('follows the rules on 1,000 boards', () => {
    for (let i = 0; i < 1000; i++) {
      const { rows, columns, answers } = generateBoard(categories, `seed-${i}`);
      const all = [...rows, ...columns];
      expect(new Set(all).size).toBe(6);
      for (const c of all) expect(all.filter((o) => o.group === c.group).length).toBeLessThanOrEqual(2);
      rows.forEach((row, r) =>
        columns.forEach((column, c) => {
          if (row.group === column.group) expect(exclusive).not.toContain(row.group);
          const cell = answers[r * 3 + c]!;
          expect(cell.size).toBeGreaterThanOrEqual(5);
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
