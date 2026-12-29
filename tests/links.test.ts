import { describe, expect, it } from 'vitest';
import { addDays, dateOf } from '../src/game/daily.ts';
import { dailyCode, parseLink } from '../src/game/links.ts';

const today = dateOf(12);

describe('parseLink', () => {
  it("opens today's board without a code", () => {
    expect(parseLink('', today)).toEqual({ type: 'daily', date: today });
  });

  it('opens a daily by its number', () => {
    expect(parseLink('daily-12', today)).toEqual({ type: 'daily', date: today });
    expect(parseLink('daily-3', today)).toEqual({ type: 'daily', date: dateOf(3) });
    expect(parseLink(dailyCode(dateOf(7)), today)).toEqual({ type: 'daily', date: dateOf(7) });
  });

  it("opens today's board instead of one that isn't out yet or never existed", () => {
    const tomorrow = dailyCode(addDays(today, 1));
    expect(parseLink(tomorrow, today)).toEqual({ type: 'daily', date: today, problem: 'not-out-yet' });
    expect(parseLink('daily-0', today)).toEqual({ type: 'daily', date: today, problem: 'unknown' });
  });

  it('treats anything else as a random board', () => {
    expect(parseLink('a_b_c_d_e_f', today)).toEqual({ type: 'random', boardId: 'a_b_c_d_e_f' });
    expect(parseLink('daily-x', today)).toEqual({ type: 'random', boardId: 'daily-x' });
  });
});
