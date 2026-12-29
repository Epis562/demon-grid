import { useState, type CSSProperties } from 'react';
import { utcDate } from '../game/daily.ts';
import { statsOf } from '../game/dailyResults.ts';
import { loadDailyResults } from '../game/storage.ts';
import { Dialog } from './Dialog.tsx';

export function StatsDialog({ onClosed }: { onClosed: () => void }) {
  const [stats] = useState(() => statsOf(loadDailyResults(), utcDate(Date.now())));
  const { currentStreak, bestStreak, played, averageScore, scores } = stats;
  const most = Math.max(1, ...scores);
  const numbers: [string, string | number][] = [
    ['Current streak', currentStreak],
    ['Best streak', bestStreak],
    ['Played', played],
    ['Average score', averageScore === null ? '–' : averageScore.toFixed(1)],
  ];

  return (
    <Dialog title="Daily stats" className="stats-dialog" onClosed={onClosed}>
      {() => (
        <>
          <dl className="stats">
            {numbers.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <table className="scores">
            <thead>
              <tr>
                <th scope="col">Score</th>
                <th scope="col">Boards</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((count, score) => (
                <tr key={score}>
                  <th scope="row">{score}</th>
                  <td>
                    <span className="score-row" style={{ '--share': count / most } as CSSProperties}>
                      {count > 0 && <span className="score-bar" />}
                      {count}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="stats-note">
            A board counts if you finish it on its own day (UTC) with at least one guess. Stats are saved only in this
            browser, so clearing its data erases them.
          </p>
        </>
      )}
    </Dialog>
  );
}
