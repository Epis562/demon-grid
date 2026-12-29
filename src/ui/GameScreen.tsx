import { useMemo, useState } from 'react';
import type { Level, Snapshot } from '../data/types.ts';
import { CELL_COUNT, SIZE } from '../game/board.ts';
import type { PlayableCategory } from '../game/categories.ts';
import { numberOf, utcDate } from '../game/daily.ts';
import { blockedReason, giveUp, guess, guessesLeft, outcome, score, shareText, solvedBy, type Game } from '../game/game.ts';
import { dailyCode } from '../game/links.ts';
import { createSearch, levelsForBoard } from '../game/search.ts';
import { AnswersDialog } from './AnswersDialog.tsx';
import { Board } from './Board.tsx';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { CopyButton } from './CopyButton.tsx';
import { DailyInfo } from './DailyInfo.tsx';
import { Ground } from './Ground.tsx';
import { GuessDialog } from './GuessDialog.tsx';
import { GuessTrack } from './GuessTrack.tsx';
import logo from './images/logo.png';
import { PastDialog } from './PastDialog.tsx';
import { StatsDialog } from './StatsDialog.tsx';
import { useGame, type Session } from './useGame.ts';

interface Props {
  snapshot: Snapshot;
  categories: PlayableCategory[];
}

export function GameScreen({ snapshot, categories }: Props) {
  const { view, setGame, newBoard, openToday, openUnlimited, retry } = useGame(categories);
  const [panel, setPanel] = useState<'past' | 'stats' | null>(null);
  const daily = view.status === 'ready' ? view.session.daily : null;
  const current = (mode: typeof view.mode) => (view.mode === mode ? 'page' : undefined);

  return (
    <>
      <header className="top">
        <h1>
          <img src={logo} width={1053} height={144} alt="Demon Grid" />
        </h1>
        <nav className="modes" aria-label="Game modes">
          <button type="button" aria-current={current('daily')} onClick={openToday}>
            Daily
          </button>
          <button type="button" aria-current={current('unlimited')} onClick={openUnlimited}>
            Unlimited
          </button>
        </nav>
        {view.mode === 'daily' && (
          <div className="daily-bar">
            {daily && (
              <p>
                #{daily.number} · {daily.difficulty}
              </p>
            )}
            <button type="button" className="text-button" onClick={() => setPanel('past')}>
              Past boards
            </button>
            <button type="button" className="text-button" onClick={() => setPanel('stats')}>
              Stats
            </button>
          </div>
        )}
      </header>

      {view.status === 'loading' && (
        <p className="notice" role="status">
          Loading the board…
        </p>
      )}
      {view.status === 'failed' && (
        <div className="notice" role="alert">
          <p>
            {view.date === utcDate(Date.now()) ? 'Today’s board' : `Board #${numberOf(view.date)}`} didn’t load. Check your
            connection and try again, or play an Unlimited board.
          </p>
          <div className="notice-actions">
            <button type="button" className="button" onClick={() => retry(view.date)}>
              Try again
            </button>
            <button type="button" className="button quiet" onClick={openUnlimited}>
              Play Unlimited
            </button>
          </div>
        </div>
      )}
      {view.status === 'ready' && (
        <Play
          snapshot={snapshot}
          session={view.session}
          setGame={setGame}
          onNewBoard={newBoard}
          onOpenToday={openToday}
          onOpenStats={() => setPanel('stats')}
        />
      )}

      {panel === 'past' && <PastDialog openDate={daily?.date} onClosed={() => setPanel(null)} />}
      {panel === 'stats' && <StatsDialog onClosed={() => setPanel(null)} />}
    </>
  );
}

interface PlayProps {
  snapshot: Snapshot;
  session: Session;
  setGame: (game: Game) => void;
  onNewBoard: () => void;
  onOpenToday: () => void;
  onOpenStats: () => void;
}

type OpenDialog = { type: 'square'; cell: number } | { type: 'give-up' } | { type: 'new-board' };

const HEADINGS = { complete: 'Grid complete!', 'out-of-guesses': 'Out of guesses', 'gave-up': 'Grid over' };

function Play({ snapshot, session, setGame, onNewBoard, onOpenToday, onOpenStats }: PlayProps) {
  const { daily, openedLate, board, game, notice } = session;
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  // Going back or forward can change the board while a dialog is open.
  const [shownBoard, setShownBoard] = useState(board);
  if (shownBoard !== board) {
    setShownBoard(board);
    setDialog(null);
  }

  const levels = useMemo(() => levelsForBoard(snapshot.levels, board.answers), [snapshot, board]);
  const search = useMemo(() => createSearch(levels), [levels]);

  const state = outcome(game);
  const playing = state === 'playing';
  const left = guessesLeft(game);
  const link = `${location.origin}${location.pathname}#${daily ? dailyCode(daily.date) : board.id}`;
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
  if (notice) {
    message = notice;
  } else if (lastGuess) {
    message = lastGuess.correct ? `${lastGuess.levelName} fits!` : `${lastGuess.levelName} doesn’t fit that square.`;
  }
  const tone = lastGuess && !notice ? (lastGuess.correct ? 'right' : 'wrong') : '';

  return (
    <>
      <div className="status" role="status">
        {playing ? (
          <p className={tone}>{message}</p>
        ) : (
          <>
            <h2>{HEADINGS[state]}</h2>
            {notice && <p>{notice}</p>}
            <p>
              You filled {score(game)} of {CELL_COUNT} squares. Pick any square to see every level that fits.
            </p>
          </>
        )}
      </div>

      {daily && (
        <DailyInfo
          daily={daily}
          openedLate={openedLate}
          over={!playing}
          onOpenToday={onOpenToday}
          onOpenStats={onOpenStats}
        />
      )}

      <main>
        <GuessTrack game={game} />
        <Board key={board.id} board={board} game={game} onOpen={openSquare} />
        <div className="actions">
          {playing ? (
            <>
              {!daily && (
                <button
                  type="button"
                  className="button"
                  onClick={() => (game.guesses.length > 0 ? setDialog({ type: 'new-board' }) : onNewBoard())}
                >
                  New board
                </button>
              )}
              <CopyButton label="Copy link" text={link} className="button quiet" />
              <button type="button" className="button danger" onClick={() => setDialog({ type: 'give-up' })}>
                Give up
              </button>
            </>
          ) : (
            <>
              {!daily && (
                <button type="button" className="button" onClick={onNewBoard}>
                  Play another
                </button>
              )}
              <CopyButton
                label="Copy result"
                text={shareText(game, link, daily?.number)}
                className={daily ? 'button' : 'button quiet'}
              />
              <CopyButton label="Copy link" text={link} className="button quiet" />
            </>
          )}
        </div>
      </main>

      <Ground game={game}>
        Level data from <a href="https://aredl.net/">AREDL</a>, with player completions also from{' '}
        <a href="https://pointercrate.com/">Pointercrate</a>, saved{' '}
        {new Date(snapshot.generatedAt).toLocaleDateString('en', { dateStyle: 'medium' })}. Extreme demons on the main
        list only. A fan project, not affiliated with AREDL, Pointercrate or RobTop Games.
      </Ground>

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
          message={
            daily && daily.date === utcDate(Date.now()) && game.guesses.length === 0
              ? 'This ends the game and shows the answers. It won’t count for your streak, because you haven’t guessed yet.'
              : 'This ends the game and shows the answers for every square.'
          }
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
          onConfirm={onNewBoard}
          onClosed={closed}
        />
      )}
    </>
  );
}
