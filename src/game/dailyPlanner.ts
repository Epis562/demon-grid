import type { Level, Snapshot } from '../data/types.ts';
import { boardFromId, generateBoard, isFairBoard, type Board } from './board.ts';
import { buildCategories, type PlayableCategory } from './categories.ts';
import { addDays, difficultyOn, numberOf, type Daily, type DailyCategory } from './daily.ts';
import { difficultyOf } from './difficulty.ts';

/** How many boards are kept ready after today's. */
export const DAYS_AHEAD = 7;
/** A category isn't used again until this many days have passed. */
export const REST_DAYS = 3;
const MAX_TRIES = 1000;

const categoryIds = (daily: Daily): string[] => [...daily.rows, ...daily.columns].map((c) => c.id);

function toDaily(date: string, { rows, columns, answers }: Board): Daily {
  const shown = ({ id, label, description, group }: PlayableCategory): DailyCategory => ({ id, label, description, group });
  return {
    number: numberOf(date),
    date,
    difficulty: difficultyOn(date),
    rows: rows.map(shown),
    columns: columns.map(shown),
    answers: answers.map((cell) => [...cell]),
  };
}

/** The categories on the boards up to REST_DAYS before a date and, if `after` is set, up to REST_DAYS after it. */
function restingCategories(dailies: ReadonlyMap<string, Daily>, date: string, after: boolean): Set<string> {
  const resting = new Set<string>();
  for (let days = 1; days <= REST_DAYS; days++) {
    for (const near of after ? [-days, days] : [-days]) {
      const daily = dailies.get(addDays(date, near));
      if (daily) for (const id of categoryIds(daily)) resting.add(id);
    }
  }
  return resting;
}

function generateDaily(
  categories: PlayableCategory[],
  levels: ReadonlyMap<string, Level>,
  date: string,
  resting: ReadonlySet<string>,
): Daily {
  const available = categories.filter((c) => !resting.has(c.id));
  for (let i = 0; i < MAX_TRIES; i++) {
    const board = generateBoard(available, `daily-${date}-${i}`);
    if (difficultyOf(board.answers, levels) === difficultyOn(date)) return toDaily(date, board);
  }
  throw new Error(`No ${difficultyOn(date)} board found for ${date}`);
}

/**
 * Returns the boards for today and the next DAYS_AHEAD days, given the ones that already exist.
 * An existing board for today is returned untouched. Later ones get their answers worked out again from
 * the latest data, and are replaced if they no longer follow the rules.
 */
export function planDailies(snapshot: Snapshot, existing: ReadonlyMap<string, Daily>, today: string): Daily[] {
  const categories = buildCategories(snapshot);
  const levels = new Map(snapshot.levels.map((l) => [l.id, l]));
  const planned = new Map([...existing].filter(([date]) => date <= today));
  const upcoming = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i + 1));

  for (const date of upcoming) {
    const old = existing.get(date);
    const board = old && boardFromId(categories, categoryIds(old).join('_'));
    if (!board || !isFairBoard(board) || difficultyOf(board.answers, levels) !== difficultyOn(date)) continue;
    const resting = restingCategories(planned, date, false);
    if (!categoryIds(old).some((id) => resting.has(id))) planned.set(date, toDaily(date, board));
  }

  // Runs after the loop above, so that a new board also avoids the categories of the boards kept after it.
  const dates = [today, ...upcoming];
  for (const date of dates) {
    if (planned.has(date)) continue;
    planned.set(date, generateDaily(categories, levels, date, restingCategories(planned, date, true)));
  }
  return dates.map((date) => planned.get(date)!);
}
