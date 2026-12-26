import { describe, expect, it } from 'vitest';
import { convertAredl, findProblems, type AredlLevel } from '../src/data/aredl.ts';
import { addCompletions, completedLevels, findCompletionProblems } from '../src/data/players.ts';
import { snapshot } from './snapshot.ts';

const tag = { id: 't1', name: 'Wave', description: 'Mostly wave.', category: 'Gamemode' };
const counts = [
  { level: null, records: 99 },
  { level: { level_id: 5, two_player: false }, records: 7 },
];
const raw = (over: Partial<AredlLevel> = {}): AredlLevel => ({
  name: 'Doppler (Solo)',
  position: 1,
  status: 'MainList',
  level_id: 5,
  two_player: false,
  tags: ['t1'],
  song: null,
  edel_enjoyment: null,
  nlw_tier: null,
  ...over,
});

describe('convertAredl', () => {
  it('removes the suffix and resolves tags', () => {
    const [level] = convertAredl([raw()], [tag], counts, '').levels;
    expect(level).toMatchObject({ id: '5', baseName: 'Doppler', tags: ['Wave'], enjoyment: null, records: 7 });
  });

  it('keeps solo and two-player entries of one level apart', () => {
    const { levels } = convertAredl([raw(), raw({ two_player: true, position: 2 })], [tag], counts, '');
    expect(levels.map((l) => [l.id, l.records])).toEqual([['5', 7], ['5_2p', null]]);
  });

  it('rejects unknown tags', () => {
    expect(() => convertAredl([raw({ tags: ['nope'] })], [tag], [], '')).toThrow(/unknown tag/);
  });
});

describe('completedLevels', () => {
  const demons = [
    { id: 1, level_id: 10 },
    { id: 2, level_id: 20 },
    { id: 3, level_id: null },
  ];
  const aredl = { records: [{ level: { level_id: 5, two_player: true } }] };

  it('combines both sites and counts verifications', () => {
    const pointercrate = { records: [{ progress: 100, demon: { id: 1 } }], verified: [{ id: 2 }] };
    expect([...completedLevels(aredl, pointercrate, demons)].sort()).toEqual(['10', '20', '5_2p']);
  });

  it('ignores unfinished records and demons without a known level', () => {
    const records = [{ progress: 99, demon: { id: 1 } }, { progress: 100, demon: { id: 3 } }, { progress: 100, demon: { id: 4 } }];
    expect([...completedLevels(aredl, { records, verified: [] }, demons)]).toEqual(['5_2p']);
  });

  it('are added to the right levels', () => {
    const { levels } = convertAredl([raw(), raw({ two_player: true, position: 2 })], [tag], counts, '');
    const added = addCompletions(levels, new Map([['a', new Set(['5', '5_2p'])], ['b', new Set(['5'])]]));
    expect(added.map((l) => l.completedBy)).toEqual([['a', 'b'], ['a']]);
  });
});

describe('findCompletionProblems', () => {
  const without = (player: string, share: number) => ({
    ...snapshot,
    levels: snapshot.levels.map((l, i) =>
      i % 100 < share * 100 ? { ...l, completedBy: l.completedBy.filter((p) => p !== player) } : l,
    ),
  });

  it('accepts the saved snapshot', () => {
    expect(findCompletionProblems(snapshot, snapshot)).toEqual([]);
  });

  it('refuses a player who lost many or all completions', () => {
    expect(findCompletionProblems(without('zeronium', 0.5), snapshot)).toEqual([expect.stringContaining('fell from')]);
    expect(findCompletionProblems(without('trick', 1))).toEqual(['no completions for Trick']);
  });
});

describe('findProblems', () => {
  it('accepts the saved snapshot', () => {
    expect(findProblems(snapshot, snapshot)).toEqual([]);
  });

  it('refuses a list that shrank by more than 5%', () => {
    const smaller = { ...snapshot, levels: snapshot.levels.slice(0, Math.floor(snapshot.levels.length * 0.94)) };
    expect(findProblems(smaller, snapshot)).toHaveLength(1);
  });

  it('refuses duplicates, missing tags and missing record counts', () => {
    const levels = snapshot.levels.map((l) => ({ ...l, id: '1', tags: [], records: null }));
    expect(findProblems({ ...snapshot, levels })).toHaveLength(3);
  });
});
