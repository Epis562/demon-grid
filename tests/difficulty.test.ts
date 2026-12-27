import { describe, expect, it } from 'vitest';
import type { Level } from '../src/data/types.ts';
import { generateBoard } from '../src/game/board.ts';
import { buildCategories } from '../src/game/categories.ts';
import { difficultyOf, isWellKnown } from '../src/game/difficulty.ts';
import { snapshot } from './snapshot.ts';

const level = (id: string, changes: Partial<Level>): Level => ({
  id,
  name: id,
  baseName: id,
  position: 800,
  legacy: false,
  tags: [],
  enjoyment: null,
  nlwTier: null,
  songId: null,
  records: null,
  completedBy: [],
  ...changes,
});

describe('isWellKnown', () => {
  it('needs a top 100 position or 250 records', () => {
    expect(isWellKnown(level('a', { position: 100 }))).toBe(true);
    expect(isWellKnown(level('a', { position: 101 }))).toBe(false);
    expect(isWellKnown(level('a', { records: 250 }))).toBe(true);
    expect(isWellKnown(level('a', { records: 249 }))).toBe(false);
  });
});

describe('difficultyOf', () => {
  const known = Array.from({ length: 20 }, (_, i) => level(`known-${i}`, { records: 250 }));
  const obscure = Array.from({ length: 20 }, (_, i) => level(`obscure-${i}`, {}));
  const levels = new Map([...known, ...obscure].map((l) => [l.id, l]));

  /** Eight squares with 20 well-known answers, and one with the given number among 20 obscure ones. */
  const boardWith = (count: number) => {
    const easy = new Set(known.map((l) => l.id));
    const hardest = new Set([...known.slice(0, count), ...obscure].map((l) => l.id));
    return [...Array.from({ length: 4 }, () => easy), hardest, ...Array.from({ length: 4 }, () => easy)];
  };

  it.each([
    [0, 'Hard'],
    [2, 'Hard'],
    [3, 'Medium'],
    [5, 'Medium'],
    [6, 'Easy'],
    [20, 'Easy'],
  ])('rates a board with %i well-known answers in its hardest square as %s', (count, expected) => {
    expect(difficultyOf(boardWith(count), levels)).toBe(expected);
  });

  it('gives every difficulty to some real boards', () => {
    const categories = buildCategories(snapshot);
    const real = new Map(snapshot.levels.map((l) => [l.id, l]));
    const found = new Set(
      Array.from({ length: 200 }, (_, i) => difficultyOf(generateBoard(categories, `d-${i}`).answers, real)),
    );
    expect(found).toEqual(new Set(['Easy', 'Medium', 'Hard']));
  });
});
