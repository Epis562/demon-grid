import { isDaily, isDailyIndex, type Daily, type DailySummary } from '../game/daily.ts';
import type { Snapshot } from './types.ts';

export async function loadSnapshot(): Promise<Snapshot> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/levels.json`);
  if (!response.ok) throw new Error(`Level data returned ${response.status}`);
  return (await response.json()) as Snapshot;
}

export async function loadDaily(date: string): Promise<Daily> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/daily/${date}.json`);
  if (!response.ok) throw new Error(`The board for ${date} returned ${response.status}`);
  const daily: unknown = await response.json();
  if (!isDaily(daily, date)) throw new Error(`The board for ${date} is damaged`);
  return daily;
}

export async function loadDailyIndex(): Promise<DailySummary[]> {
  // The index changes every day, so a stored copy is only used after checking that it's current.
  const response = await fetch(`${import.meta.env.BASE_URL}data/daily/index.json`, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`The list of boards returned ${response.status}`);
  const index: unknown = await response.json();
  if (!isDailyIndex(index)) throw new Error('The list of boards is damaged');
  return index;
}
