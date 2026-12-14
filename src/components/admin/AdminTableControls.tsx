import React from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function AdminLoadingState({ label = 'Loading records from Neon PostgreSQL...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-charcoal/12 bg-paper px-6 py-16 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-forest" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-charcoal">{label}</p>
    </div>
  );
}

export function AdminErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-lg border border-red-800/30 bg-red-50/70 p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-800" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-red-950">Unable to load administrative data</p>
          <p className="mt-0.5 text-xs leading-relaxed text-red-900">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-md border border-red-900/30 bg-paper px-3.5 text-xs font-medium text-red-950 hover:bg-cream"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}

export function AdminEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-charcoal/20 bg-paper px-6 py-14 text-center">
      <Inbox className="h-7 w-7 text-charcoal-muted" aria-hidden="true" />
      <h3 className="mt-3 font-display text-lg font-medium text-charcoal">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-charcoal-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function AdminPagination({
  page,
  limit,
  total,
  onPageChange,
}: {
  page: number;
  limit: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-charcoal/12 bg-paper px-4 py-3 text-xs text-charcoal-muted">
      <span className="font-mono tabular-nums">
        Showing {start}–{end} of {total}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex min-h-[36px] items-center gap-1 rounded border border-charcoal/20 bg-cream px-2.5 font-medium text-charcoal hover:bg-cream-surface disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Prev
        </button>
        <span className="font-mono tabular-nums text-charcoal">
          Page {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex min-h-[36px] items-center gap-1 rounded border border-charcoal/20 bg-cream px-2.5 font-medium text-charcoal hover:bg-cream-surface disabled:opacity-45"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
