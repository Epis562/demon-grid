// Downloads AREDL's level list and saves it as public/data/levels.json.
// Usage: npm run fetch-data
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { convertAredl, findProblems, type AredlLevel, type AredlRecordCount, type AredlTag } from '../src/data/aredl.ts';
import type { Snapshot } from '../src/data/types.ts';

const API = 'https://api.aredl.net/v2/api/aredl';
const OUTPUT = fileURLToPath(new URL('../public/data/levels.json', import.meta.url));

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return (await response.json()) as T;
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

const [levels, tags, recordCounts, previous] = await Promise.all([
  getJson<AredlLevel[]>(`${API}/levels`),
  getJson<AredlTag[]>(`${API}/tags`),
  getJson<AredlRecordCount[]>(`${API}/statistics/records`),
  readPrevious(),
]);

const snapshot = convertAredl(levels, tags, recordCounts, new Date().toISOString());
const problems = findProblems(snapshot, previous);

if (problems.length) {
  console.error(`Snapshot not saved: ${problems.join('; ')}`);
  process.exitCode = 1;
} else {
  await writeFile(`${OUTPUT}.tmp`, serialize(snapshot));
  await rename(`${OUTPUT}.tmp`, OUTPUT);
  console.log(`Saved ${snapshot.levels.length} levels and ${snapshot.tags.length} tags`);
}
