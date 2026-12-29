import { describe, expect, it } from 'vitest';
import type { Level } from '../src/data/types.ts';
import type { Board } from '../src/game/board.ts';
import { blockedReason, giveUp, guess, guessesLeft, newGame, outcome, score, shareText } from '../src/game/game.ts';

// Level "r0".."r8" is right in the square with that number. "x0".."x8" are wrong everywhere.
const board: Board = {
  id: 'test',
  rows: [],
  columns: [],
  answers: Array.from({ length: 9 }, (_, i) => new Set([`r${i}`, 'shared'])),
};
const level = (id: string) => ({ id, name: id }) as Level;
const play = (moves: [number, string][]) => moves.reduce((g, [cell, id]) => guess(g, board, cell, level(id)), newGame(board));

describe('guess', () => {
  it('scores a right guess and uses a turn', () => {
    const game = play([[0, 'r0']]);
    expect([score(game), guessesLeft(game)]).toEqual([1, 8]);
  });

  it('uses a turn on a wrong guess', () => {
    const game = play([[0, 'x0']]);
    expect([score(game), guessesLeft(game)]).toEqual([0, 8]);
  });

  it('blocks reusing a placed level, at no cost', () => {
    const game = play([[0, 'shared']]);
    expect(blockedReason(game, 1, 'shared')).toBe('used');
    expect(guess(game, board, 1, level('shared'))).toBe(game);
  });

  it('blocks repeating a wrong guess in the same square only', () => {
    const game = play([[0, 'r1']]);
    expect(blockedReason(game, 0, 'r1')).toBe('tried');
    expect(guess(game, board, 0, level('r1'))).toBe(game);
    expect(score(guess(game, board, 1, level('r1')))).toBe(1);
  });

  it('ignores solved squares and squares off the board', () => {
    const game = play([[0, 'r0']]);
    expect(guess(game, board, 0, level('shared'))).toBe(game);
    expect(guess(game, board, 9, level('shared'))).toBe(game);
  });
});

describe('ending', () => {
  it('ends when the board is full', () => {
    const game = play(Array.from({ length: 9 }, (_, i) => [i, `r${i}`]));
    expect([outcome(game), score(game)]).toEqual(['complete', 9]);
  });

  it('ends when guesses run out, and allows no more', () => {
    const game = play(Array.from({ length: 9 }, (_, i) => [0, `x${i}`]));
    expect(outcome(game)).toBe('out-of-guesses');
    expect(guess(game, board, 1, level('r1'))).toBe(game);
  });

  it('ends when the player gives up, and allows no more', () => {
    const game = giveUp(play([[0, 'r0']]));
    expect(outcome(game)).toBe('gave-up');
    expect(guess(game, board, 1, level('r1'))).toBe(game);
  });

  it('keeps a finished result when giving up afterwards', () => {
    const game = play(Array.from({ length: 9 }, (_, i) => [i, `r${i}`]));
    expect(giveUp(game)).toBe(game);
  });
});

it('builds share text', () => {
  expect(shareText(play([[0, 'r0'], [4, 'r4'], [5, 'x1']]), 'URL')).toBe('Demon Grid 2/9\n🟩⬛⬛\n⬛🟩⬛\n⬛⬛⬛\nURL');
});

it('puts the number of a daily in its share text', () => {
  expect(shareText(play([[0, 'r0']]), 'URL', 12)).toMatch(/^Demon Grid #12 1\/9\n/);
});
