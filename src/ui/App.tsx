import { useEffect, useState } from 'react';
import { loadSnapshot } from '../data/load.ts';
import { buildCategories, type PlayableCategory } from '../game/categories.ts';
import type { Snapshot } from '../data/types.ts';
import { GameScreen } from './GameScreen.tsx';

interface Loaded {
  snapshot: Snapshot;
  categories: PlayableCategory[];
}

export function App() {
  const [loaded, setLoaded] = useState<Loaded | 'error' | null>(null);

  useEffect(() => {
    loadSnapshot().then(
      (snapshot) => setLoaded({ snapshot, categories: buildCategories(snapshot) }),
      (error: unknown) => {
        console.error(error);
        setLoaded('error');
      },
    );
  }, []);

  if (loaded === null) return <p className="notice">Loading levels…</p>;
  if (loaded === 'error') {
    return (
      <div className="notice">
        <p>The level data didn’t load. Check your connection and try again.</p>
        <button type="button" className="button" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    );
  }
  return <GameScreen {...loaded} />;
}
