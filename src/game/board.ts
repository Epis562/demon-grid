import type { PlayableCategory } from './categories.ts';
import { createRandom } from './random.ts';

export const SIZE = 3;
export const CELL_COUNT = SIZE * SIZE;

export interface Board {
  /** The six category IDs. Used in links and as the key for saved games. */
  id: string;
  rows: PlayableCategory[];
  columns: PlayableCategory[];
  /** Valid level IDs for each square, row by row. */
  answers: ReadonlySet<string>[];
}

const MIN_ANSWERS = 5;
const MAX_ANSWERS = 300;
const MAX_PER_GROUP = 2;
const MAX_OVERLAP = 0.9;
const MAX_TRIES = 10_000;

/** Categories in these groups exclude or contain each other, so they must not cross. */
const NO_CROSSING = new Set(['Version', 'Length', 'Position', 'Enjoyment', 'NLW tier', 'Name']);

/** How often each group is drawn. Groups not listed get 1. */
const GROUP_WEIGHTS: Record<string, number> = {
  Gameplay: 5,
  Gamemode: 4,
  Version: 2,
  Length: 2,
  Position: 2,
  Name: 2,
};

export function createBoard(rows: PlayableCategory[], columns: PlayableCategory[]): Board {
  return {
    id: [...rows, ...columns].map((c) => c.id).join('_'),
    rows,
    columns,
    answers: rows.flatMap((row) => columns.map((column) => row.levelIds.intersection(column.levelIds))),
  };
}

/** Whether nine different levels can fill the board (bipartite matching). */
export function canBeFilled(answers: ReadonlySet<string>[]): boolean {
  const cellByLevel = new Map<string, number>();
  const assign = (cell: number, seen: Set<string>): boolean => {
    for (const level of answers[cell]!) {
      if (seen.has(level)) continue;
      seen.add(level);
      const holder = cellByLevel.get(level);
      if (holder === undefined || assign(holder, seen)) {
        cellByLevel.set(level, cell);
        return true;
      }
    }
    return false;
  };
  return answers.every((_, cell) => assign(cell, new Set()));
}

/** Whether nearly every level in the smaller category is also in the larger one. */
function isRedundant(a: PlayableCategory, b: PlayableCategory): boolean {
  const shared = a.levelIds.intersection(b.levelIds).size;
  return shared > MAX_OVERLAP * Math.min(a.levelIds.size, b.levelIds.size);
}

/** Checks a board against every generator rule. */
export function isFairBoard({ rows, columns, answers }: Board): boolean {
  const all = [...rows, ...columns];
  if (new Set(all.map((c) => c.id)).size !== all.length) return false;

  const perGroup = Map.groupBy(all, (c) => c.group);
  if ([...perGroup.values()].some((members) => members.length > MAX_PER_GROUP)) return false;
  if (rows.some((r) => NO_CROSSING.has(r.group) && columns.some((c) => c.group === r.group))) return false;

  if (answers.some((a) => a.size < MIN_ANSWERS || a.size > MAX_ANSWERS)) return false;
  if (all.some((a, i) => all.slice(i + 1).some((b) => isRedundant(a, b)))) return false;
  return canBeFilled(answers);
}

/** Picks a group by weight and then a category in it, so large groups don't crowd out small ones. */
function pickCategories(categories: PlayableCategory[], random: () => number): PlayableCategory[] {
  const groups = [...Map.groupBy(categories, (c) => c.group)];
  const weight = (group: string) => GROUP_WEIGHTS[group] ?? 1;
  const total = groups.reduce((sum, [group]) => sum + weight(group), 0);

  return Array.from({ length: SIZE * 2 }, () => {
    let roll = random() * total;
    const [, members] = groups.find(([group]) => (roll -= weight(group)) < 0) ?? groups.at(-1)!;
    return members[Math.floor(random() * members.length)]!;
  });
}

/** Generates a fair board. The same seed and level data always give the same board. */
export function generateBoard(categories: PlayableCategory[], seed: string): Board {
  const random = createRandom(seed);
  for (let i = 0; i < MAX_TRIES; i++) {
    const picked = pickCategories(categories, random);
    const board = createBoard(picked.slice(0, SIZE), picked.slice(SIZE));
    if (isFairBoard(board)) return board;
  }
  throw new Error('No fair board found. The level data may be incomplete.');
}

/**
 * Rebuilds a board from its ID, or returns null if it can't be played.
 * Fairness limits aren't applied, so old links keep working when the list moves slightly.
 */
export function boardFromId(categories: PlayableCategory[], id: string): Board | null {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const picked = id.split('_').map((part) => byId.get(part));
  if (picked.length !== SIZE * 2 || !picked.every((c) => c !== undefined)) return null;
  const board = createBoard(picked.slice(0, SIZE), picked.slice(SIZE));
  return canBeFilled(board.answers) ? board : null;
}
