import type { Level } from '../data/types.ts';

/** Lowercase, without accents, spaces or punctuation. */
const normalize = (text: string) =>
  text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');

/**
 * The levels that can be guessed on a board: the main list, plus any answers that have moved to the legacy list
 * since the board was made.
 */
export const levelsForBoard = (levels: Level[], answers: readonly ReadonlySet<string>[]): Level[] =>
  levels.filter((level) => !level.legacy || answers.some((cell) => cell.has(level.id)));

export type Search = (query: string) => Level[];

const MIN_QUERY = 2;

/** Best matches first: exact name, then start of name, start of a word, anywhere. Ties are alphabetical. */
export function createSearch(levels: Level[], limit = 30): Search {
  const entries = levels
    .map((level) => ({
      level,
      full: normalize(level.name),
      base: normalize(level.baseName),
      // The name from each word onwards, so "space ii" finds "Thinking Space II".
      tails: level.name.split(/\s+/).map((_, i, words) => normalize(words.slice(i).join(' '))),
    }))
    .sort((a, b) => a.level.name.localeCompare(b.level.name, 'en', { sensitivity: 'base' }));

  return (query) => {
    const text = normalize(query);
    if (!text) return [];
    const rank = (e: (typeof entries)[number]): number => {
      if (e.base === text || e.full === text) return 0;
      if (text.length < MIN_QUERY) return -1;
      if (e.full.startsWith(text)) return 1;
      if (e.tails.some((tail) => tail.startsWith(text))) return 2;
      return e.full.includes(text) ? 3 : -1;
    };
    return entries
      .map((e) => ({ level: e.level, rank: rank(e) }))
      .filter((r) => r.rank >= 0)
      .sort((a, b) => a.rank - b.rank)
      .slice(0, limit)
      .map((r) => r.level);
  };
}
