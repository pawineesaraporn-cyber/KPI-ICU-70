import { useEffect } from 'react';

export interface ConfirmDialogState {
  title: string;
  description: string;
  details: { label: string; value: string }[];
  warningNote?: string;
  confirmLabel: string;
  cancelLabel?: string;
  isBusy?: boolean;
  onConfirm: () => void;
}

interface ConfirmActionModalProps {
  dialog: ConfirmDialogState | null;
  onCancel: () => void;
}

export function ConfirmActionModal({ dialog, onCancel }: ConfirmActionModalProps) {
  useEffect(() => {
    if (!dialog) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !dialog.isBusy) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dialog, onCancel]);

  if (!dialog) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/45 flex items-center justify-center p-gutter-md"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && !dialog.isBusy) onCancel();
      }}
    >
      <div className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-xl p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-start gap-gutter-md">
          <div className="w-10 h-10 rounded-md bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              table_edit
            </span>
          </div>
          <div className="min-w-0">
            <h3
              id="confirm-modal-title"
              className="font-headline text-headline-md text-light-on-surface"
            >
              {dialog.title}
            </h3>
            <p
              id="confirm-modal-desc"
              className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs"
            >
              {dialog.description}
            </p>
          </div>
        </div>

        {dialog.details.length > 0 && (
          <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
            {dialog.details.map((row) => (
              <div
                key={row.label}
                className="flex items-start justify-between gap-gutter-md text-body-sm"
              >
                <span className="font-label text-light-on-surface-variant shrink-0">
                  {row.label}
                </span>
                <span className="font-body text-light-on-surface text-right break-words">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        )}

        {dialog.warningNote && (
          <div className="p-gutter-sm rounded-md bg-warning-container/60 border border-warning/30 flex items-start gap-gutter-xs text-on-warning-container">
            <span className="material-symbols-outlined text-body-lg shrink-0" aria-hidden="true">
              info
            </span>
            <p className="font-body text-body-sm">{dialog.warningNote}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
          <button
            type="button"
            disabled={dialog.isBusy}
            onClick={onCancel}
            className="px-gutter-md py-gutter-xs min-h-[40px] rounded-md bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container font-label text-label-md transition-colors duration-120 disabled:opacity-50 cursor-pointer"
          >
            {dialog.cancelLabel ?? 'ยกเลิก'}
          </button>
          <button
            type="button"
            disabled={dialog.isBusy}
            onClick={dialog.onConfirm}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-xs min-h-[40px] rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md transition-colors duration-120 shadow-sm disabled:opacity-60 cursor-pointer"
          >
            <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
              {dialog.isBusy ? 'progress_activity' : 'check'}
            </span>
            <span>{dialog.isBusy ? 'กำลังบันทึก...' : dialog.confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
