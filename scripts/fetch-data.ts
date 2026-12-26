// Downloads AREDL's level list, plus chosen players' completions from AREDL and Pointercrate, and saves them as public/data/levels.json.
// Usage: npm run fetch-data
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { convertAredl, findProblems, type AredlLevel, type AredlRecordCount, type AredlTag } from '../src/data/aredl.ts';
import {
  addCompletions,
  completedLevels,
  findCompletionProblems,
  PLAYERS,
  type AredlProfile,
  type PointercrateDemon,
  type PointercratePlayer,
} from '../src/data/players.ts';
import type { Snapshot } from '../src/data/types.ts';

const API = 'https://api.aredl.net/v2/api/aredl';
const POINTERCRATE = 'https://pointercrate.com/api';
const OUTPUT = fileURLToPath(new URL('../public/data/levels.json', import.meta.url));

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return (await response.json()) as T;
}

async function getDemons(): Promise<PointercrateDemon[]> {
  const pageSize = 100;
  const demons: PointercrateDemon[] = [];
  while (true) {
    const page = await getJson<PointercrateDemon[]>(
      `${POINTERCRATE}/v2/demons/listed/?limit=${pageSize}&after=${demons.length}`,
    );
    demons.push(...page);
    if (page.length < pageSize) return demons;
  }
}

/** Fetched one player at a time, because AREDL limits how fast requests can be made. */
async function getCompletions(): Promise<Map<string, Set<string>>> {
  const demons = await getDemons();
  const completions = new Map<string, Set<string>>();
  for (const player of PLAYERS) {
    const [aredl, pointercrate] = await Promise.all([
      getJson<AredlProfile>(`${API}/profile/user/${player.aredl}`),
      getJson<{ data: PointercratePlayer }>(`${POINTERCRATE}/v1/players/${player.pointercrate}/`),
    ]);
    completions.set(player.id, completedLevels(aredl, pointercrate.data, demons));
  }
  return completions;
}

async function readPrevious(): Promise<Snapshot | undefined> {
  try {
    return JSON.parse(await readFile(OUTPUT, 'utf8')) as Snapshot;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

/** One level per line, so changes between snapshots are easy to read. */
function serialize({ generatedAt, tags, levels }: Snapshot): string {
  const lines = (items: unknown[]) => items.map((item) => JSON.stringify(item)).join(',\n');
  return `{"generatedAt":${JSON.stringify(generatedAt)},\n"tags":[\n${lines(tags)}\n],\n"levels":[\n${lines(levels)}\n]}\n`;
}

const [levels, tags, recordCounts, completions, previous] = await Promise.all([
  getJson<AredlLevel[]>(`${API}/levels`),
  getJson<AredlTag[]>(`${API}/tags`),
  getJson<AredlRecordCount[]>(`${API}/statistics/records`),
  getCompletions(),
  readPrevious(),
]);

const converted = convertAredl(levels, tags, recordCounts, new Date().toISOString());
const snapshot: Snapshot = { ...converted, levels: addCompletions(converted.levels, completions) };
const problems = [...findProblems(snapshot, previous), ...findCompletionProblems(snapshot, previous)];

if (problems.length) {
  console.error(`Snapshot not saved: ${problems.join('; ')}`);
  process.exitCode = 1;
} else {
  await writeFile(`${OUTPUT}.tmp`, serialize(snapshot));
  await rename(`${OUTPUT}.tmp`, OUTPUT);
  console.log(`Saved ${snapshot.levels.length} levels and ${snapshot.tags.length} tags`);
}
