import { useMemo, useState } from 'react';
import type { Level, Snapshot } from '../data/types.ts';
import { CELL_COUNT, SIZE } from '../game/board.ts';
import type { PlayableCategory } from '../game/categories.ts';
import { blockedReason, giveUp, guess, guessesLeft, outcome, score, shareText, solvedBy } from '../game/game.ts';
import { createSearch } from '../game/search.ts';
import { AnswersDialog } from './AnswersDialog.tsx';
import { Board } from './Board.tsx';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { CopyButton } from './CopyButton.tsx';
import { GuessDialog } from './GuessDialog.tsx';
import { useGame } from './useGame.ts';

interface Props {
  snapshot: Snapshot;
  categories: PlayableCategory[];
}

type OpenDialog = { type: 'square'; cell: number } | { type: 'give-up' } | { type: 'new-board' };

const HEADINGS = { complete: 'Grid complete!', 'out-of-guesses': 'Out of guesses', 'gave-up': 'Grid over' };

export function GameScreen({ snapshot, categories }: Props) {
  const { board, game, badLink, setGame, startNew } = useGame(categories);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const levels = useMemo(() => snapshot.levels.filter((l) => !l.legacy), [snapshot]);
  const search = useMemo(() => createSearch(levels), [levels]);

  const state = outcome(game);
  const playing = state === 'playing';
  const left = guessesLeft(game);
  const link = `${location.origin}${location.pathname}#${board.id}`;
  const lastGuess = game.guesses.at(-1);

  const cell = dialog?.type === 'square' ? dialog.cell : 0;
  const row = board.rows[Math.floor(cell / SIZE)]!;
  const column = board.columns[cell % SIZE]!;

  const [mode, setMode] = useState<'guess' | 'answers'>('guess');
  const openSquare = (target: number) => {
    // Fixed when the dialog opens, so the last guess doesn't swap it for the answers as it closes.
    setMode(playing ? 'guess' : 'answers');
    setDialog({ type: 'square', cell: target });
  };
  const closed = () => setDialog(null);

  let message = 'Pick a square, then name a level that fits its row and its column.';
  if (badLink && !lastGuess) message = 'That link doesn’t lead to a playable board, so here’s another one.';
  if (lastGuess) {
    message = lastGuess.correct ? `${lastGuess.levelName} fits!` : `${lastGuess.levelName} doesn’t fit that square.`;
  }

  return (
    <>
      <header className="top">
        <h1>Demon Grid</h1>
        <nav aria-label="Board">
          <CopyButton label="Copy link" text={link} className="button quiet" />
          <button
            type="button"
            className="button quiet"
            onClick={() => (playing && game.guesses.length > 0 ? setDialog({ type: 'new-board' }) : startNew())}
          >
            New board
          </button>
        </nav>
      </header>

      <main>
        <Board key={board.id} board={board} game={game} onOpen={openSquare} />

        <section className="panel" aria-label="Game status">
          {playing ? (
            <>
              <p className="guesses">
                <strong>{left}</strong> {left === 1 ? 'guess' : 'guesses'} left
              </p>
              <p className="message" role="status">
                {message}
              </p>
              <button type="button" className="button quiet" onClick={() => setDialog({ type: 'give-up' })}>
                Give up
              </button>
            </>
          ) : (
            <>
              <div role="status">
                <h2>{HEADINGS[state]}</h2>
                <p className="guesses">
                  <strong>{score(game)}</strong> out of {CELL_COUNT}
                </p>
                <p className="message">Pick any square to see every level that fits.</p>
              </div>
              <div className="actions">
                <CopyButton label="Copy result" text={shareText(game, link)} />
                <button type="button" className="button" onClick={startNew}>
                  Play another
                </button>
              </div>
            </>
          )}
        </section>
      </main>

      <footer>
        Level data from <a href="https://aredl.net/">AREDL</a>, saved{' '}
        {new Date(snapshot.generatedAt).toLocaleDateString('en', { dateStyle: 'medium' })}. Extreme demons on the main
        list only. A fan project, not affiliated with AREDL or RobTop Games.
      </footer>

      {dialog?.type === 'square' && mode === 'guess' && (
        <GuessDialog
          row={row}
          column={column}
          guessesLeft={left}
          search={search}
          blocked={(levelId) => blockedReason(game, cell, levelId)}
          onGuess={(level: Level) => setGame(guess(game, board, cell, level))}
          onClosed={closed}
        />
      )}
      {dialog?.type === 'square' && mode === 'answers' && (
        <AnswersDialog
          title={`${row.label} × ${column.label}`}
          answers={levels.filter((l) => board.answers[cell]!.has(l.id))}
          chosenId={solvedBy(game, cell)?.levelId}
          onClosed={closed}
        />
      )}
      {dialog?.type === 'give-up' && (
        <ConfirmDialog
          title="Give up?"
          message="This ends the game and shows the answers for every square."
          confirmLabel="Give up"
          onConfirm={() => setGame(giveUp(game))}
          onClosed={closed}
        />
      )}
      {dialog?.type === 'new-board' && (
        <ConfirmDialog
          title="Start a new board?"
          message="You can come back to this one only if you copy its link first."
          confirmLabel="New board"
          onConfirm={startNew}
          onClosed={closed}
        />
      )}
    </>
  );
}
