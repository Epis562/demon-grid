import { PLAYERS } from '../data/players.ts';
import type { Level, Snapshot } from '../data/types.ts';

/** The parts of a category that players see. */
export interface CategoryInfo {
  /** Short and stable, because it appears in share links. */
  id: string;
  label: string;
  description: string;
  group: string;
}

export interface Category extends CategoryInfo {
  matches(level: Level): boolean;
}

/** A category with the IDs of its main-list levels. */
export interface PlayableCategory extends Category {
  levelIds: ReadonlySet<string>;
}

const slug = (text: string) =>
  text.toLowerCase().replaceAll('+', '-plus').replace(/[^a-z0-9.]+/g, '-');

function tagCategories(snapshot: Snapshot): Category[] {
  return snapshot.tags.map((tag) => ({
    id: slug(tag.name),
    label: tag.name,
    description: tag.description,
    group: tag.group,
    matches: (level) => level.tags.includes(tag.name),
  }));
}

function positionCategories(): Category[] {
  const range = (id: string, label: string, from: number, to: number): Category => ({
    id,
    label,
    description:
      from === 1
        ? `Currently in the top ${to} on AREDL.`
        : to === Infinity
          ? `Currently placed #${from} or lower on AREDL’s main list.`
          : `Currently placed #${from} to #${to} on AREDL.`,
    group: 'Position',
    matches: (level) => !level.legacy && level.position >= from && level.position <= to,
  });
  return [
    range('top-150', 'Top 150', 1, 150),
    range('pos-151-500', '#151–500', 151, 500),
    range('pos-501-1000', '#501–1000', 501, 1000),
    range('pos-1001-plus', '#1001+', 1001, Infinity),
  ];
}

function enjoymentCategories(): Category[] {
  return [70, 80].map((min) => ({
    id: `enjoy-${min}`,
    label: `${min}+ enjoyment`,
    description: `Players rate its enjoyment ${min} or more out of 100 on average.`,
    group: 'Enjoyment',
    matches: (level) => level.enjoyment !== null && level.enjoyment >= min,
  }));
}

function recordCategories(): Category[] {
  const count = (id: string, label: string, description: string, test: (records: number) => boolean): Category => ({
    id: `records-${id}`,
    label,
    description: `${description} The verification isn’t counted.`,
    group: 'Records',
    matches: (level) => level.records !== null && test(level.records),
  });
  return [
    count('under-50', 'Under 50 records', 'Fewer than 50 players have a record on AREDL.', (n) => n < 50),
    ...[250, 500, 1000].map((min) =>
      count(`${min}`, `${min}+ records`, `At least ${min} players have a record on AREDL.`, (n) => n >= min),
    ),
  ];
}

/**
 * Hardest first. Small neighbouring tiers are merged so that each category has a fair number of levels.
 * The "Fuck" tier is left out: it's small, and its levels are spread over the whole list.
 */
export const NLW_GROUPS: { label: string; tiers: string[] }[] = [
  { label: 'Inexorable to Merciless', tiers: ['Inexorable', 'Excruciating', 'Merciless'] },
  { label: 'Terrifying / Catastrophic', tiers: ['Terrifying', 'Catastrophic'] },
  { label: 'Relentless / Remorseless', tiers: ['Relentless', 'Remorseless'] },
  { label: 'Extreme / Insane', tiers: ['Extreme', 'Insane'] },
  { label: 'Very Hard / Hard', tiers: ['Very Hard', 'Hard'] },
  { label: 'Medium', tiers: ['Medium'] },
  { label: 'Easy', tiers: ['Easy'] },
  { label: 'Beginner', tiers: ['Beginner'] },
];

function nlwCategories(): Category[] {
  const names = new Intl.ListFormat('en', { type: 'disjunction' });
  return NLW_GROUPS.map(({ label, tiers }) => ({
    id: `nlw-${tiers.map(slug).join('-')}`,
    label: `NLW ${label}`,
    description: `In the ${names.format(tiers)} tier of the NLW difficulty ranking for extreme demons.`,
    group: 'NLW tier',
    matches: (level) => level.nlwTier !== null && tiers.includes(level.nlwTier),
  }));
}

function nameCategories(): Category[] {
  const name = (id: string, label: string, description: string, test: (name: string) => boolean): Category => ({
    id: `name-${id}`,
    label,
    description: `${description} Anything in brackets after the name is ignored.`,
    group: 'Name',
    matches: (level) => test(level.baseName),
  });
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter) =>
    name(letter.toLowerCase(), `Starts with ${letter}`, `The name starts with ${letter}.`, (n) =>
      n.toUpperCase().startsWith(letter),
    ),
  );
  return [
    name('one-word', 'One word', 'The name has no spaces.', (n) => !/\s/.test(n)),
    name('multi-word', '2+ words', 'The name has at least two words.', (n) => /\s/.test(n)),
    name('short', '5 or fewer characters', 'The name is at most 5 characters, counting spaces.', (n) => [...n].length <= 5),
    name('digit', 'Has a digit', 'The name contains a digit from 0 to 9.', (n) => /\d/.test(n)),
    name('caps', 'ALL CAPS', 'Every letter in the name is a capital.', (n) => n === n.toUpperCase() && n !== n.toLowerCase()),
    ...letters,
  ];
}

function playerCategories(): Category[] {
  return PLAYERS.map(({ id, name }) => ({
    id: `player-${id}`,
    label: `Completed by ${name}`,
    description: `${name} has a completion or verification listed on AREDL or Pointercrate.`,
    group: 'Player',
    matches: (level) => level.completedBy.includes(id),
  }));
}

/** Every category, whatever its size. The generator skips small ones, but old links may still use them. */
export function buildCategories(snapshot: Snapshot): PlayableCategory[] {
  const levels = snapshot.levels.filter((l) => !l.legacy);
  return [
    ...tagCategories(snapshot),
    ...positionCategories(),
    ...enjoymentCategories(),
    ...recordCategories(),
    ...nlwCategories(),
    ...nameCategories(),
    ...playerCategories(),
  ].map((c) => ({ ...c, levelIds: new Set(levels.filter((l) => c.matches(l)).map((l) => l.id)) }));
}
