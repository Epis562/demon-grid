import { describe, expect, it } from 'vitest';
import { convertAredl, findProblems, type AredlLevel } from '../src/data/aredl.ts';
import { snapshot } from './snapshot.ts';

const tag = { id: 't1', name: 'Wave', description: 'Mostly wave.', category: 'Gamemode' };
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
    const [level] = convertAredl([raw()], [tag], '').levels;
    expect(level).toMatchObject({ id: '5', baseName: 'Doppler', tags: ['Wave'], enjoyment: null });
  });

  it('keeps solo and two-player entries of one level apart', () => {
    const { levels } = convertAredl([raw(), raw({ two_player: true, position: 2 })], [tag], '');
    expect(levels.map((l) => l.id)).toEqual(['5', '5_2p']);
  });

  it('rejects unknown tags', () => {
    expect(() => convertAredl([raw({ tags: ['nope'] })], [tag], '')).toThrow(/unknown tag/);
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

  it('refuses duplicates and missing tags', () => {
    const levels = snapshot.levels.map((l) => ({ ...l, id: '1', tags: [] }));
    expect(findProblems({ ...snapshot, levels })).toHaveLength(2);
  });
});
