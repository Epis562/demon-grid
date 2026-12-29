import type { Level } from '../data/types.ts';

export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** A level is well known if it's this high on the list or has this many records. */
const WELL_KNOWN_POSITION = 100;
const WELL_KNOWN_RECORDS = 250;

/** How many well-known answers the hardest square needs. Boards below the Medium limit are Hard. */
const EASY_MIN = 6;
const MEDIUM_MIN = 3;

export function isWellKnown(level: Level): boolean {
  return (
    (!level.legacy && level.position <= WELL_KNOWN_POSITION) ||
    (level.records !== null && level.records >= WELL_KNOWN_RECORDS)
  );
}

/** The number of well-known answers in the square that has the fewest. */
export function fewestWellKnown(answers: readonly ReadonlySet<string>[], levels: ReadonlyMap<string, Level>): number {
  const counts = answers.map((cell) => {
    let count = 0;
    for (const id of cell) {
      const level = levels.get(id);
      if (level && isWellKnown(level)) count++;
    }
    return count;
  });
  return Math.min(...counts);
}

/** Rates a board by its hardest square. Takes the valid level IDs of each square. */
export function difficultyOf(answers: readonly ReadonlySet<string>[], levels: ReadonlyMap<string, Level>): Difficulty {
  const fewest = fewestWellKnown(answers, levels);
  if (fewest >= EASY_MIN) return 'Easy';
  return fewest >= MEDIUM_MIN ? 'Medium' : 'Hard';
}
