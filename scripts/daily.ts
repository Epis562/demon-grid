// Creates the daily boards for today and the next 7 days in public/data/daily, and updates the ones that haven't started.
// Usage: npm run daily
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import type { Snapshot } from '../src/data/types.ts';
import { addDays, isDaily, utcDate, type Daily } from '../src/game/daily.ts';
import { DAYS_AHEAD, planDailies, REST_DAYS } from '../src/game/dailyPlanner.ts';

const DATA = new URL('../public/data/', import.meta.url);
const fileOf = (date: string) => new URL(`daily/${date}.json`, DATA);

async function readText(file: URL): Promise<string | undefined> {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

function parseDaily(text: string, date: string): Daily | undefined {
  try {
    const value: unknown = JSON.parse(text);
    return isDaily(value, date) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** One square per line, so changes are easy to read. */
function serialize({ rows, columns, answers, ...info }: Daily): string {
  const lines = (items: unknown[]) => items.map((item) => JSON.stringify(item)).join(',\n');
  const head = JSON.stringify(info).slice(0, -1);
  return `${head},\n"rows":[\n${lines(rows)}\n],\n"columns":[\n${lines(columns)}\n],\n"answers":[\n${lines(answers)}\n]}\n`;
}

const today = utcDate(Date.now());
const snapshot = JSON.parse(await readFile(new URL('levels.json', DATA), 'utf8')) as Snapshot;

const texts = new Map<string, string>();
const existing = new Map<string, Daily>();
for (let days = -REST_DAYS; days <= DAYS_AHEAD; days++) {
  const date = addDays(today, days);
  const text = await readText(fileOf(date));
  if (text === undefined) continue;
  texts.set(date, text);
  const daily = parseDaily(text, date);
  if (daily) existing.set(date, daily);
  // Boards that have started must never change, so a person has to look at this.
  else if (date <= today) throw new Error(`The board for ${date} is damaged. No files were changed.`);
}

await mkdir(new URL('daily/', DATA), { recursive: true });
for (const daily of planDailies(snapshot, existing, today)) {
  const { date, number, difficulty, rows, columns } = daily;
  const old = texts.get(date);
  let status = 'unchanged';
  if (old === undefined || date > today) {
    const text = serialize(daily);
    if (text !== old) {
      await writeFile(new URL(`${date}.json.tmp`, fileOf(date)), text);
      await rename(new URL(`${date}.json.tmp`, fileOf(date)), fileOf(date));
      status = old === undefined ? 'created' : 'updated';
    }
  }
  const labels = (axis: Daily['rows']) => axis.map((c) => c.label).join(', ');
  console.log(`${date} #${number} ${difficulty}, ${status}: ${labels(rows)} × ${labels(columns)}`);
}
