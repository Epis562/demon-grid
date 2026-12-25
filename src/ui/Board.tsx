import { useId, type CSSProperties } from 'react';
import { CELL_COUNT, SIZE, type Board as BoardData } from '../game/board.ts';
import type { PlayableCategory } from '../game/categories.ts';
import { outcome, score, solvedBy, type Game } from '../game/game.ts';

interface Props {
  board: BoardData;
  game: Game;
  onOpen: (cell: number) => void;
}

export function Board({ board, game, onOpen }: Props) {
  const over = outcome(game) !== 'playing';
  return (
    <table className="board">
      <thead>
        <tr>
          <td className="score">
            <strong>
              {score(game)}/{CELL_COUNT}
            </strong>{' '}
            filled
          </td>
          {board.columns.map((category) => (
            <th key={category.id} scope="col">
              <CategoryLabel category={category} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {board.rows.map((row, r) => (
          <tr key={row.id}>
            <th scope="row">
              <CategoryLabel category={row} />
            </th>
            {board.columns.map((column, c) => {
              const cell = r * SIZE + c;
              return (
                <td key={column.id}>
                  <Square
                    name={`${row.label} and ${column.label}`}
                    game={game}
                    cell={cell}
                    over={over}
                    answerCount={board.answers[cell]!.size}
                    onOpen={() => onOpen(cell)}
                  />
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CategoryLabel({ category }: { category: PlayableCategory }) {
  const id = useId();
  return (
    <>
      <button type="button" className="category" popoverTarget={id} title={category.description}>
        <span className="category-group">{category.group}</span>
        <span className="category-label" style={longestWordStyle(category.label)}>
          {category.label}
        </span>
      </button>
      <div id={id} popover="auto" className="description">
        {category.description}
      </div>
    </>
  );
}

interface SquareProps {
  name: string;
  game: Game;
  cell: number;
  over: boolean;
  answerCount: number;
  onOpen: () => void;
}

function Square({ name, game, cell, over, answerCount, onOpen }: SquareProps) {
  const solved = solvedBy(game, cell);
  const misses = game.guesses.filter((g) => g.cell === cell && !g.correct).length;
  const last = game.guesses.at(-1);
  const missed = last?.cell === cell && !last.correct;
  const status = solved ? 'solved' : over ? 'unsolved' : 'open';
  const missText = misses ? `, ${misses} wrong` : '';
  const label = `${name}: ${solved ? solved.levelName : `empty${missText}`}${over ? `. See ${answerCount} answers` : ''}`;

  return (
    <button
      type="button"
      className={`square ${status}`}
      aria-label={label}
      aria-disabled={solved && !over ? true : undefined}
      onClick={() => (over || !solved) && onOpen()}
    >
      {/* A new key replays the flash when the same square is missed again. */}
      {missed && !over && <span key={game.guesses.length} className="square-flash" />}
      {solved && (
        <span className="square-name" style={longestWordStyle(solved.levelName)}>
          {solved.levelName}
        </span>
      )}
      {over && <span className="square-count">{answerCount} answers</span>}
      {!solved && !over && misses > 0 && (
        <span className="square-misses" aria-hidden="true">
          {'✕'.repeat(misses)}
        </span>
      )}
    </button>
  );
}

/** Lets the CSS size text so that long words don't break. */
const longestWordStyle = (text: string) =>
  ({ '--longest-word': Math.max(...text.split(/\s+/).map((word) => word.length)) }) as CSSProperties;
