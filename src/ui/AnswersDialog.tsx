import type { Level } from '../data/types.ts';
import { Dialog } from './Dialog.tsx';

interface Props {
  title: string;
  /** In list order. */
  answers: Level[];
  /** The player's own correct answer, if any. */
  chosenId: string | undefined;
  onClosed: () => void;
}

export function AnswersDialog({ title, answers, chosenId, onClosed }: Props) {
  return (
    <Dialog title={title} className="answers-dialog" onClosed={onClosed}>
      {() => (
        <>
          <p>{answers.length} levels fit this square.</p>
          <ol className="answers" tabIndex={0} aria-label="Answers in AREDL order">
            {answers.map((level) => (
              <li key={level.id} className={level.id === chosenId ? 'chosen' : undefined}>
                <span className="answer-position">#{level.position}</span> {level.name}
                {level.id === chosenId && <small>Your answer</small>}
              </li>
            ))}
          </ol>
        </>
      )}
    </Dialog>
  );
}
