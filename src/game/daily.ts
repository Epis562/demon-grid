import { boardIdOf, CELL_COUNT, SIZE, type Board } from './board.ts';
import type { CategoryInfo } from './categories.ts';
import { DIFFICULTIES, type Difficulty } from './difficulty.ts';

/** The date of board #1. Provisional: set it to the first day of the test week, and never change it after that. */
export const FIRST_DAY = '2026-12-28';

/** The contents of `daily/<date>.json`. Categories are saved in full, so later data changes can't alter the board. */
export interface Daily {
  number: number;
  /** In UTC, as YYYY-MM-DD. */
  date: string;
  difficulty: Difficulty;
  rows: CategoryInfo[];
  columns: CategoryInfo[];
  /** Valid level IDs for each square, row by row. */
  answers: string[][];
}

/** One board in `daily/index.json`, which lists every board so that past ones can be browsed. */
export type DailySummary = Pick<Daily, 'date' | 'difficulty'>;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The UTC date at a time, which is when daily boards change. */
export const utcDate = (time: number): string => new Date(time).toISOString().slice(0, 10);

export const addDays = (date: string, days: number): string => utcDate(Date.parse(date) + days * DAY_MS);

/** Board #1 is on FIRST_DAY. Earlier dates give 0 or less. */
export const numberOf = (date: string): number => (Date.parse(date) - Date.parse(FIRST_DAY)) / DAY_MS + 1;

export const dateOf = (number: number): string => addDays(FIRST_DAY, number - 1);

/** When the day after this one starts, which is when the next board comes out. */
export const endOf = (date: string): number => Date.parse(date) + DAY_MS;

/** The difficulty of generated boards: Easy from Monday to Wednesday, Medium from Thursday to Saturday, Hard on Sunday. */
export function difficultyOn(date: string): Difficulty {
  const weekday = new Date(date).getUTCDay();
  if (weekday === 0) return 'Hard';
  return weekday <= 3 ? 'Easy' : 'Medium';
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isCategory = (value: unknown): boolean =>
  isObject(value) &&
  ['id', 'label', 'group'].every((key) => typeof value[key] === 'string' && value[key] !== '') &&
  typeof value.description === 'string';

const isAnswerList = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((id) => typeof id === 'string') &&
  new Set(value).size === value.length;

const isDifficulty = (value: unknown): boolean => DIFFICULTIES.some((difficulty) => difficulty === value);

export const isDailyIndex = (value: unknown): value is DailySummary[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      isObject(item) &&
      typeof item.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      isDifficulty(item.difficulty),
  );

/** The boards from before today, newest first. The index also lists the ones that aren't out yet. */
export const pastBoards = (index: DailySummary[], today: string): DailySummary[] =>
  index.filter(({ date }) => date >= FIRST_DAY && date < today).sort((a, b) => (a.date < b.date ? 1 : -1));

/** Whether the contents of a daily file are complete and belong to this date. */
export function isDaily(value: unknown, date: string): value is Daily {
  if (!isObject(value)) return false;
  const { rows, columns, answers } = value;
  return (
    value.date === date &&
    value.number === numberOf(date) &&
    isDifficulty(value.difficulty) &&
    [rows, columns].every((axis) => Array.isArray(axis) && axis.length === SIZE && axis.every(isCategory)) &&
    Array.isArray(answers) &&
    answers.length === CELL_COUNT &&
    answers.every(isAnswerList)
  );
}

export const boardOf = ({ rows, columns, answers }: Daily): Board => ({
  id: boardIdOf(rows, columns),
  rows,
  columns,
  answers: answers.map((cell) => new Set(cell)),
});
