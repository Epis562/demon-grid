import { Dialog } from './Dialog.tsx';

interface Props {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClosed: () => void;
}

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClosed }: Props) {
  return (
    <Dialog title={title} onClosed={onClosed}>
      {(close) => (
        <>
          <p>{message}</p>
          <div className="actions">
            <button type="button" className="button" data-autofocus onClick={close}>
              Keep playing
            </button>
            <button
              type="button"
              className="button danger"
              onClick={() => {
                onConfirm();
                close();
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
