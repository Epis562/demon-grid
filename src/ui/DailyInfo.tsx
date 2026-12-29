import { endOf, numberOf, utcDate, type Daily } from '../game/daily.ts';
import { counts, statsOf } from '../game/dailyResults.ts';
import { loadDailyResults } from '../game/storage.ts';
import { useClock } from './useClock.ts';

const MINUTE_MS = 60_000;

function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}

interface Props {
  daily: Daily;
  openedLate: boolean;
  over: boolean;
  onOpenToday: () => void;
  onOpenStats: () => void;
}

/** The streak after finishing a daily, the time until the next board, and an offer to open it once it's out. */
export function DailyInfo({ daily, openedLate, over, onOpenToday, onOpenStats }: Props) {
  const today = useClock(utcDate);
  const isToday = daily.date === today;
  return (
    <div className="daily-info">
      {!over && !isToday && <p>This past board doesn’t count for your streak.</p>}
      {over && <Streak date={daily.date} today={today} />}
      {over && isToday && <Countdown date={daily.date} />}
      {over && (
        <button type="button" className="text-button" onClick={onOpenStats}>
          See your stats
        </button>
      )}
      {/* Always present, so that screen readers announce the new board when it appears. */}
      <div className="new-daily" role="status">
        {!isToday && !openedLate && (
          <>
            <span>Board #{numberOf(today)} is out.</span>
            <button type="button" className="button" onClick={onOpenToday}>
              Play today’s board
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Streak({ date, today }: { date: string; today: string }) {
  const results = loadDailyResults();
  const result = results.get(date);
  // Nothing is saved when the browser blocks storage.
  if (!result) return null;
  const { currentStreak } = statsOf(results, today);
  return (
    <p>
      {!counts(date, result) && 'This board doesn’t count for your streak. '}
      Streak: <strong>{currentStreak === 1 ? '1 day' : `${currentStreak} days`}</strong>
    </p>
  );
}

function Countdown({ date }: { date: string }) {
  const minutes = useClock((now) => Math.max(1, Math.ceil((endOf(date) - now) / MINUTE_MS)));
  return (
    <p>
      Next board in <strong>{formatMinutes(minutes)}</strong>
    </p>
  );
}
