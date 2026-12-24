import { expect, it } from 'vitest';
import type { Level } from '../src/data/types.ts';
import { createSearch } from '../src/game/search.ts';
import { snapshot } from './snapshot.ts';

const make = (names: string[]) =>
  createSearch(names.map((name) => ({ name, baseName: name.replace(/ \(.*/, '') }) as Level));

it('ranks exact names, then starts, then words, then anything', () => {
  const search = make(['Collapse Zone', 'The Lapse', 'Lapse II', 'Collapse', 'Lapse']);
  expect(search('lapse').map((l) => l.name)).toEqual(['Lapse', 'Lapse II', 'The Lapse', 'Collapse', 'Collapse Zone']);
});

it('ignores case, spaces and punctuation', () => {
  expect(make(["Don't Stop"])('DONT st')).toHaveLength(1);
});

it('needs two characters unless the name is one character', () => {
  const search = make(['X', 'Xo']);
  expect(search('x').map((l) => l.name)).toEqual(['X']);
  expect(search('')).toEqual([]);
});

it('can find every level by its full name', () => {
  const search = createSearch(snapshot.levels);
  for (const level of snapshot.levels) expect(search(level.name)).toContain(level);
});
