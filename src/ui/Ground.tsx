import type { CSSProperties, ReactNode } from 'react';
import { MAX_GUESSES, type Game } from '../game/game.ts';
import cube from './images/cube.svg';

/** The strip of level at the bottom of the page. The cube moves along it with each guess, and jumps when one is right. */
export function Ground({ game, children }: { game: Game; children: ReactNode }) {
  const used = game.guesses.length;
  const last = game.guesses.at(-1);
  return (
    <footer className="ground" style={{ '--progress': used / MAX_GUESSES } as CSSProperties}>
      <span className="embers" />
      <span className="runner">
        {/* A new key replays the animation. */}
        <img key={used} className={last ? (last.correct ? 'jump' : 'bump') : undefined} src={cube} alt="" />
      </span>
      <p>{children}</p>
    </footer>
  );
}
