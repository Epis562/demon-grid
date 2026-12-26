import type { Level, Snapshot, Tag } from './types.ts';

/** The parts of AREDL's responses that we use. */
export interface AredlLevel {
  name: string;
  position: number;
  status: string;
  level_id: number;
  two_player: boolean;
  tags: string[];
  song: number | null;
  edel_enjoyment: number | null;
  nlw_tier: string | null;
}

export interface AredlTag {
  id: string;
  name: string;
  description: string;
  category: string;
}

/** One row of /statistics/records. The row without a level is the total for the whole list. */
export interface AredlRecordCount {
  level: { level_id: number; two_player: boolean } | null;
  records: number;
}

export const levelKey = (l: { level_id: number; two_player: boolean }) =>
  l.two_player ? `${l.level_id}_2p` : String(l.level_id);

export function convertAredl(
  rawLevels: AredlLevel[],
  rawTags: AredlTag[],
  rawCounts: AredlRecordCount[],
  generatedAt: string,
): Snapshot {
  const recordCounts = new Map(rawCounts.flatMap((c) => (c.level ? [[levelKey(c.level), c.records] as const] : [])));
  const tagNames = new Map(rawTags.map((t) => [t.id, t.name]));

  const tags: Tag[] = rawTags.map((t) => ({ name: t.name, description: t.description, group: t.category }));

  const levels: Level[] = rawLevels.map((l) => ({
    id: levelKey(l),
    name: l.name.trim(),
    baseName: l.name.replace(/\s*\([^)]*\)\s*$/, '').trim() || l.name.trim(),
    position: l.position,
    legacy: l.status !== 'MainList',
    tags: l.tags.map((id) => {
      const name = tagNames.get(id);
      if (name === undefined) throw new Error(`${l.name} has unknown tag ${id}`);
      return name;
    }),
    enjoyment: l.edel_enjoyment ?? null,
    nlwTier: l.nlw_tier ?? null,
    songId: l.song ?? null,
    records: recordCounts.get(levelKey(l)) ?? null,
    completedBy: [],
  }));

  levels.sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
  return { generatedAt, tags, levels };
}

export const MAX_SHRINK = 0.05;

/** Returns the reasons a new snapshot must not replace the previous one. */
export function findProblems(next: Snapshot, previous?: Snapshot): string[] {
  const problems: string[] = [];
  const { levels, tags } = next;

  if (levels.length < 100) problems.push(`only ${levels.length} levels`);
  if (new Set(levels.map((l) => l.id)).size !== levels.length) problems.push('duplicate level IDs');
  if (new Set(tags.map((t) => t.name)).size !== tags.length) problems.push('duplicate tag names');

  const broken = levels.filter((l) => !l.name || !/^\d+(_2p)?$/.test(l.id) || !Number.isInteger(l.position));
  if (broken.length) problems.push(`${broken.length} levels with a bad name, ID or position`);

  const tagged = levels.filter((l) => l.tags.length > 0).length;
  if (tagged < levels.length * 0.9) problems.push(`only ${tagged} of ${levels.length} levels have tags`);

  const counted = levels.filter((l) => l.records !== null).length;
  if (counted < levels.length * 0.9) problems.push(`only ${counted} of ${levels.length} levels have record counts`);

  if (previous && levels.length < previous.levels.length * (1 - MAX_SHRINK)) {
    problems.push(`level count fell from ${previous.levels.length} to ${levels.length}`);
  }
  return problems;
}
