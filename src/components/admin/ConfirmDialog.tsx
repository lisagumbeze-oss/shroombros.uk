import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'primary' | 'danger' | 'warning';
  requireReason?: boolean;
  reasonLabel?: string;
  reasonMinLength?: number;
  reasonPlaceholder?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  tone = 'primary',
  requireReason = false,
  reasonLabel = 'Audit Reason',
  reasonMinLength = 8,
  reasonPlaceholder = 'Provide a clear operational or compliance justification...',
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setReason('');
    setError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, busy, onCancel]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (requireReason && trimmed.length < reasonMinLength) {
      setError(`Please enter at least ${reasonMinLength} characters for the audit log.`);
      return;
    }
    setError(null);
    onConfirm(trimmed);
  };

  const confirmButtonClass =
    tone === 'danger'
      ? 'bg-red-800 text-cream hover:bg-red-900'
      : tone === 'warning'
        ? 'bg-ochre-dark text-cream hover:bg-charcoal'
        : 'bg-forest text-cream hover:bg-forest-deep';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-lg border border-charcoal/15 bg-paper p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-charcoal/15 bg-cream-surface text-charcoal">
              <AlertTriangle className="h-4 w-4 text-ochre-dark" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="confirm-dialog-title"
                className="font-display text-lg font-semibold text-charcoal"
              >
                {title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-charcoal-muted">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close confirmation dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded text-charcoal-muted hover:bg-cream-surface hover:text-charcoal"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {requireReason && (
          <div className="mt-4">
            <label
              htmlFor="confirm-dialog-reason"
              className="block text-xs font-semibold tracking-wide text-charcoal uppercase"
            >
              {reasonLabel}
            </label>
            <textarea
              id="confirm-dialog-reason"
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={reasonPlaceholder}
              className="mt-1.5 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal placeholder:text-charcoal-muted/70"
            />
            {error && <p className="mt-1 text-xs font-medium text-red-700">{error}</p>}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[42px] whitespace-nowrap rounded-md border border-charcoal/20 bg-paper px-4 text-sm font-medium text-charcoal hover:bg-cream-surface disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className={`min-h-[42px] whitespace-nowrap rounded-md px-4 text-sm font-medium transition-colors disabled:opacity-60 ${confirmButtonClass}`}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
