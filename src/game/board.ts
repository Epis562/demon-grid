import type { CategoryInfo, PlayableCategory } from './categories.ts';
import { createRandom } from './random.ts';

export const SIZE = 3;
export const CELL_COUNT = SIZE * SIZE;

export interface Board {
  /** The six category IDs. Used in links and as the key for saved games. */
  id: string;
  rows: CategoryInfo[];
  columns: CategoryInfo[];
  /** Valid level IDs for each square, row by row. */
  answers: ReadonlySet<string>[];
}

/** A board made from the current level data. Daily boards are read from a file instead. */
export interface GeneratedBoard extends Board {
  rows: PlayableCategory[];
  columns: PlayableCategory[];
}

/** The ID of a board with these categories. */
export const boardIdOf = (rows: CategoryInfo[], columns: CategoryInfo[]): string =>
  [...rows, ...columns].map((c) => c.id).join('_');

/** Smaller categories are never drawn, but links that already use them still open. */
export const MIN_LEVELS = 40;
const MIN_ANSWERS = 10;
const MAX_ANSWERS = 300;
const MAX_PER_GROUP = 2;
const MAX_OVERLAP = 0.9;
const MAX_TRIES = 10_000;

/**
 * Rows and columns must not both use groups from the same set. Within one of these groups, categories
 * exclude or contain each other. Position and NLW tier both rank difficulty, so they nearly do too.
 */
const NO_CROSSING = [['Version'], ['Length'], ['Position', 'NLW tier'], ['Enjoyment'], ['Records'], ['Name']];

/** How often each group is drawn. Groups not listed get 1. */
const GROUP_WEIGHTS: Record<string, number> = {
  Gameplay: 5,
  Gamemode: 4,
  Version: 2,
  Length: 2,
  Name: 3,
  'NLW tier': 0.5,
};

/** How often each category is drawn within its group. Categories not listed get 1. */
const CATEGORY_WEIGHTS: Record<string, number> = {
  // Pairs with more categories than 2.0, so at equal weight it appears four times as often.
  '1.9ps': 0.25,
  // Outside the top levels, most of these are little known.
  'records-under-50': 0.5,
};

export function createBoard(rows: PlayableCategory[], columns: PlayableCategory[]): GeneratedBoard {
  return {
    id: boardIdOf(rows, columns),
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
export function isFairBoard({ rows, columns, answers }: GeneratedBoard): boolean {
  const all = [...rows, ...columns];
  if (new Set(all.map((c) => c.id)).size !== all.length) return false;

  const perGroup = Map.groupBy(all, (c) => c.group);
  if ([...perGroup.values()].some((members) => members.length > MAX_PER_GROUP)) return false;
  const uses = (axis: PlayableCategory[], groups: string[]) => axis.some((c) => groups.includes(c.group));
  if (NO_CROSSING.some((groups) => uses(rows, groups) && uses(columns, groups))) return false;

  if (answers.some((a) => a.size < MIN_ANSWERS || a.size > MAX_ANSWERS)) return false;
  if (all.some((a, i) => all.slice(i + 1).some((b) => isRedundant(a, b)))) return false;
  return canBeFilled(answers);
}

function pickWeighted<T>(items: T[], weight: (item: T) => number, random: () => number): T {
  let roll = random() * items.reduce((sum, item) => sum + weight(item), 0);
  return items.find((item) => (roll -= weight(item)) < 0) ?? items.at(-1)!;
}

/** Picks a group by weight and then a category in it, so large groups don't crowd out small ones. */
function pickCategories(categories: PlayableCategory[], random: () => number): PlayableCategory[] {
  const groups = [...Map.groupBy(categories, (c) => c.group)];
  return Array.from({ length: SIZE * 2 }, () => {
    const [, members] = pickWeighted(groups, ([group]) => GROUP_WEIGHTS[group] ?? 1, random);
    return pickWeighted(members, (c) => CATEGORY_WEIGHTS[c.id] ?? 1, random);
  });
}

/** Generates a fair board. The same seed and level data always give the same board. */
export function generateBoard(categories: PlayableCategory[], seed: string): GeneratedBoard {
  const random = createRandom(seed);
  const largeEnough = categories.filter((c) => c.levelIds.size >= MIN_LEVELS);
  for (let i = 0; i < MAX_TRIES; i++) {
    const picked = pickCategories(largeEnough, random);
    const board = createBoard(picked.slice(0, SIZE), picked.slice(SIZE));
    if (isFairBoard(board)) return board;
  }
  throw new Error('No fair board found. The level data may be incomplete.');
}

/**
 * Rebuilds a board from its ID, or returns null if it can't be played.
 * Neither fairness limits nor MIN_LEVELS are applied, so old links keep working when the list moves slightly.
 */
export function boardFromId(categories: PlayableCategory[], id: string): GeneratedBoard | null {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const picked = id.split('_').map((part) => byId.get(part));
  if (picked.length !== SIZE * 2 || !picked.every((c) => c !== undefined)) return null;
  const board = createBoard(picked.slice(0, SIZE), picked.slice(SIZE));
  return canBeFilled(board.answers) ? board : null;
}
