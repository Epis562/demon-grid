import { guessesLeft, MAX_GUESSES, outcome, type Game } from '../game/game.ts';

/** One block per guess: green for right, crossed out for wrong, gold while still to come. */
export function GuessTrack({ game }: { game: Game }) {
  const left = guessesLeft(game);
  return (
    <div className="track">
      <div className="track-blocks" aria-hidden="true">
        {Array.from({ length: MAX_GUESSES }, (_, i) => {
          const guess = game.guesses[i];
          const status = guess ? (guess.correct ? 'right' : 'wrong') : game.gaveUp ? 'unused' : 'left';
          return <span key={i} className={status} />;
        })}
      </div>
      {outcome(game) === 'playing' && (
        <p>
          <strong>{left}</strong> {left === 1 ? 'guess' : 'guesses'} left
        </p>
      )}
    </div>
  );
}
