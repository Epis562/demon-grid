import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';

interface Props {
  title: string;
  className?: string;
  /** Called once the dialog has closed and focus has gone back to where it was. */
  onClosed: () => void;
  children: (close: () => void) => ReactNode;
}

/** A modal dialog that is open for as long as it's rendered. */
export function Dialog({ title, className = '', onClosed, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current!;
    if (dialog.open) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, []);

  const close = () => ref.current?.close();

  // Safari doesn't support closedby="any" yet.
  const closeOnOutsideClick = (event: MouseEvent<HTMLDialogElement>) => {
    if ('closedBy' in HTMLDialogElement.prototype || event.target !== ref.current) return;
    const box = ref.current.getBoundingClientRect();
    const inside =
      event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) close();
  };

  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-labelledby={titleId}
      onClose={onClosed}
      onClick={closeOnOutsideClick}
      {...{ closedby: 'any' }}
    >
      <header className="dialog-header">
        <h1 id={titleId}>{title}</h1>
        <button type="button" className="close" aria-label="Close" onClick={close}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </header>
      {children(close)}
    </dialog>
  );
}
