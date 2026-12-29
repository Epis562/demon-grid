import { isDaily, type Daily } from '../game/daily.ts';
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
