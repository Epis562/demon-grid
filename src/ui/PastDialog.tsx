import { useEffect, useState } from 'react';
import { loadDailyIndex } from '../data/load.ts';
import { CELL_COUNT } from '../game/board.ts';
import { numberOf, pastBoards, utcDate, type DailySummary } from '../game/daily.ts';
import type { DailyResult } from '../game/dailyResults.ts';
import { outcome, score } from '../game/game.ts';
import { dailyCode } from '../game/links.ts';
import { loadDailyResults } from '../game/storage.ts';
import { Dialog } from './Dialog.tsx';

interface Props {
  /** The date of the board on screen. */
  openDate: string | undefined;
  onClosed: () => void;
}

// Board dates are in UTC, so they must not shift to the player's time zone.
const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en', { dateStyle: 'medium', timeZone: 'UTC' });

function progress(result: DailyResult | undefined): string {
  if (result && outcome(result.game) !== 'playing') return `${score(result.game)}/${CELL_COUNT}`;
  return result && result.game.guesses.length > 0 ? 'In progress' : 'Not played';
}

export function PastDialog({ openDate, onClosed }: Props) {
  const [boards, setBoards] = useState<DailySummary[] | 'loading' | 'failed'>('loading');
  const [results] = useState(loadDailyResults);

  useEffect(() => {
    let closed = false;
    loadDailyIndex().then(
      (index) => !closed && setBoards(pastBoards(index, utcDate(Date.now()))),
      (error: unknown) => {
        console.error(error);
        if (!closed) setBoards('failed');
      },
    );
    return () => {
      closed = true;
    };
  }, []);

  let message = 'Past boards don’t count for your streak.';
  if (boards === 'loading') message = 'Loading the boards…';
  if (boards === 'failed') message = 'The list didn’t load. Check your connection, then close this window and open it again.';
  if (boards.length === 0) message = 'There are no past boards yet.';

  return (
    <Dialog title="Past boards" className="past-dialog" onClosed={onClosed}>
      {(close) => (
        <>
          <p role="status">{message}</p>
          {Array.isArray(boards) && boards.length > 0 && (
            <ul className="past">
              {boards.map(({ date, difficulty }) => {
                const status = progress(results.get(date));
                return (
                  <li key={date}>
                    {/* The new address opens the board. */}
                    <a href={`#${dailyCode(date)}`} aria-current={date === openDate ? 'page' : undefined} onClick={close}>
                      <strong>#{numberOf(date)}</strong>
                      <span>
                        {difficulty} <small>{formatDate(date)}</small>
                      </span>
                      <span className={status === 'Not played' ? 'past-status unplayed' : 'past-status'}>{status}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </Dialog>
  );
}
