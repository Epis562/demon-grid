import { dateOf, numberOf } from './daily.ts';

/** What the part of the address after the # points to. */
export type Link =
  | { type: 'daily'; date: string; problem?: 'not-out-yet' | 'unknown' }
  | { type: 'random'; boardId: string };

/** No code, or a daily that can't be opened, leads to today's board. */
export function parseLink(code: string, today: string): Link {
  if (code === '') return { type: 'daily', date: today };
  const digits = /^daily-(\d{1,6})$/.exec(code)?.[1];
  if (digits === undefined) return { type: 'random', boardId: code };
  const number = Number(digits);
  if (number > numberOf(today)) return { type: 'daily', date: today, problem: 'not-out-yet' };
  if (number < 1) return { type: 'daily', date: today, problem: 'unknown' };
  return { type: 'daily', date: dateOf(number) };
}

/** The code for sharing a daily, which keeps leading to the same board on later days. */
export const dailyCode = (date: string): string => `daily-${numberOf(date)}`;
