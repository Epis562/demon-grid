import { useEffect, useId, useMemo, useState, type KeyboardEvent } from 'react';
import type { Level } from '../data/types.ts';
import type { PlayableCategory } from '../game/categories.ts';
import type { Blocked } from '../game/game.ts';
import type { Search } from '../game/search.ts';
import { Dialog } from './Dialog.tsx';

interface Props {
  row: PlayableCategory;
  column: PlayableCategory;
  guessesLeft: number;
  search: Search;
  blocked: (levelId: string) => Blocked | null;
  onGuess: (level: Level) => void;
  onClosed: () => void;
}

const BLOCKED_TEXT: Record<Blocked, string> = { used: 'On the board', tried: 'Already tried here' };

export function GuessDialog({ row, column, guessesLeft, search, blocked, onGuess, onClosed }: Props) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const results = useMemo(() => search(query), [search, query]);
  const optionId = (index: number) => `${id}-option-${index}`;

  useEffect(() => {
    if (active >= 0) document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [id, active]);

  const message = !query.trim()
    ? 'Type at least 2 letters of a level name.'
    : results.length === 0
      ? query.trim().length < 2
        ? 'Keep typing…'
        : 'No main-list level has that name.'
      : '';

  return (
    <Dialog title={`${row.label} × ${column.label}`} className="guess-dialog" onClosed={onClosed}>
      {(close) => {
        const submit = (level: Level) => {
          if (blocked(level.id)) return;
          onGuess(level);
          close();
        };

        const onKeyDown = (event: KeyboardEvent) => {
          if (event.nativeEvent.isComposing || results.length === 0) return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            const from = active < 0 && step < 0 ? 0 : active;
            setActive((from + step + results.length) % results.length);
          } else if (event.key === 'Enter') {
            event.preventDefault();
            // The first Enter only highlights the top result, so a stray one can't cost a guess.
            const level = results[active];
            if (level) submit(level);
            else setActive(0);
          }
        };

        return (
          <>
            <ul className="requirements">
              {[row, column].map((category) => (
                <li key={category.id}>
                  <strong>{category.label}</strong> {category.description}
                </li>
              ))}
            </ul>
            <label className="search">
              <span>
                Level name <small>{guessesLeft === 1 ? 'Last guess' : `${guessesLeft} guesses left`}</small>
              </span>
              <input
                data-autofocus
                type="text"
                role="combobox"
                aria-expanded={results.length > 0}
                aria-controls={`${id}-list`}
                aria-autocomplete="list"
                aria-activedescendant={active >= 0 ? optionId(active) : undefined}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="go"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(-1);
                }}
                onKeyDown={onKeyDown}
              />
            </label>
            <p className="search-message" role="status">
              {message}
            </p>
            <ul id={`${id}-list`} className="results" role="listbox" aria-label="Matching levels">
              {results.map((level, index) => {
                const reason = blocked(level.id);
                return (
                  <li
                    key={level.id}
                    id={optionId(index)}
                    role="option"
                    aria-selected={index === active}
                    aria-disabled={reason ? true : undefined}
                    // Keeps focus, and the phone keyboard, on the text box.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => submit(level)}
                  >
                    {level.name}
                    {reason && <small>{BLOCKED_TEXT[reason]}</small>}
                  </li>
                );
              })}
            </ul>
          </>
        );
      }}
    </Dialog>
  );
}
