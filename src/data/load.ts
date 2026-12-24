import type { Snapshot } from './types.ts';

export async function loadSnapshot(): Promise<Snapshot> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/levels.json`);
  if (!response.ok) throw new Error(`Level data returned ${response.status}`);
  return (await response.json()) as Snapshot;
}
