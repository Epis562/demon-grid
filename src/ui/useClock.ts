import { useSyncExternalStore } from 'react';

/** Also checks when the page is shown again, because browsers pause timers in hidden tabs. */
function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, 1000);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onChange);
  };
}

/** Reads a value from the time, and renders again only when the value changes. */
export const useClock = <T extends string | number>(read: (now: number) => T): T =>
  useSyncExternalStore(subscribe, () => read(Date.now()));
