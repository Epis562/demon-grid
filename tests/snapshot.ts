import { readFileSync } from 'node:fs';
import type { Snapshot } from '../src/data/types.ts';

export const snapshot = JSON.parse(
  readFileSync(new URL('../public/data/levels.json', import.meta.url), 'utf8'),
) as Snapshot;
