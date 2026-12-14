import React from 'react';
import {
  AlertTriangle,
  Archive,
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  FileSearch,
  MailCheck,
  MailWarning,
  ShieldAlert,
} from 'lucide-react';
import type { GovernanceWorkflowState, ProductAvailability } from '../../shared/types';

export function WorkflowStatusTag({ state }: { state: GovernanceWorkflowState }) {
  const config: Record<
    GovernanceWorkflowState,
    { label: string; tone: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    PUBLISHED: {
      label: 'Published',
      tone: 'border-forest/30 bg-forest/10 text-forest-deep',
      Icon: CheckCircle2,
    },
    APPROVED: {
      label: 'Approved',
      tone: 'border-sage/50 bg-sage/15 text-forest-deep',
      Icon: Eye,
    },
    UNDER_REVIEW: {
      label: 'Under Review',
      tone: 'border-ochre/45 bg-ochre/15 text-charcoal',
      Icon: FileSearch,
    },
    PENDING_REVIEW: {
      label: 'Pending Review',
      tone: 'border-charcoal/20 bg-cream-surface text-charcoal',
      Icon: Clock,
    },
    NEEDS_MORE_INFORMATION: {
      label: 'Needs Info',
      tone: 'border-ochre-dark/40 bg-ochre/20 text-charcoal',
      Icon: AlertTriangle,
    },
    REJECTED: {
      label: 'Rejected',
      tone: 'border-red-800/30 bg-red-50 text-red-900',
      Icon: Ban,
    },
    SUSPENDED: {
      label: 'Suspended',
      tone: 'border-red-800/30 bg-red-50 text-red-900',
      Icon: ShieldAlert,
    },
  };

  const { label, tone, Icon } = config[state] ?? config.PENDING_REVIEW;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${tone}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

export function AvailabilityTag({
  availability,
  archived = false,
}: {
  availability: ProductAvailability;
  archived?: boolean;
}) {
  if (archived) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-charcoal/20 bg-cream-surface px-2 py-0.5 text-xs font-medium text-charcoal-muted whitespace-nowrap">
        <Archive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Archived
      </span>
    );
  }

  const map: Record<ProductAvailability, { label: string; tone: string }> = {
    IN_STOCK: { label: 'In Stock', tone: 'border-forest/30 bg-forest/10 text-forest-deep' },
    LOW_STOCK: { label: 'Low Stock', tone: 'border-ochre-dark/40 bg-ochre/20 text-charcoal' },
    OUT_OF_STOCK: { label: 'Out of Stock', tone: 'border-red-800/30 bg-red-50 text-red-900' },
    DEMO_ONLY: { label: 'Demo Only', tone: 'border-charcoal/20 bg-cream-surface text-charcoal-muted' },
  };

  const entry = map[availability] ?? map.OUT_OF_STOCK;

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${entry.tone}`}
    >
      {entry.label}
    </span>
  );
}

export function OutboxStatusTag({
  status,
}: {
  status: 'QUEUED' | 'SENT' | 'FAILED' | 'SKIPPED_UNCONFIGURED';
}) {
  const map = {
    SENT: {
      label: 'Sent',
      tone: 'border-forest/30 bg-forest/10 text-forest-deep',
      Icon: MailCheck,
    },
    QUEUED: {
      label: 'Queued',
      tone: 'border-ochre/45 bg-ochre/15 text-charcoal',
      Icon: Clock,
    },
    FAILED: {
      label: 'Failed',
      tone: 'border-red-800/30 bg-red-50 text-red-900',
      Icon: MailWarning,
    },
    SKIPPED_UNCONFIGURED: {
      label: 'Skipped (Unconfigured)',
      tone: 'border-charcoal/20 bg-cream-surface text-charcoal-muted',
      Icon: AlertTriangle,
    },
  };
  const { label, tone, Icon } = map[status] ?? map.QUEUED;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${tone}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

export function formatUtcTimestamp(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

export function formatGbp(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return 'Price on Enquiry';
  }
  return `£${amount.toFixed(2)}`;
}
