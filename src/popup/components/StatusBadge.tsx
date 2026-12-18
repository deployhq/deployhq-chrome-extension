import type { DeploymentStatus } from '@/shared/types';
import { STATUS_LABELS } from '@/shared/constants';

interface StatusBadgeProps {
  status: DeploymentStatus;
  size?: 'sm' | 'md';
}

// soft-strong: neutral-soft matches the page background in light mode.
const NEUTRAL = { badge: 'bg-neutral-soft-strong text-neutral-fg', dot: 'bg-neutral-dot' };

const STATUS_TONES: Record<string, { badge: string; dot: string }> = {
  completed: { badge: 'bg-success-soft text-success-fg', dot: 'bg-success-dot' },
  failed: { badge: 'bg-danger-soft text-danger-fg', dot: 'bg-danger-dot' },
  running: { badge: 'bg-info-soft text-info-fg', dot: 'bg-info-dot' },
  pending: { badge: 'bg-warning-soft text-warning-fg', dot: 'bg-warning-dot' },
  cancelled: NEUTRAL,
  preview_pending: { badge: 'bg-accent-soft text-accent-fg', dot: 'bg-accent-dot' },
};

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const tone = STATUS_TONES[status] ?? NEUTRAL;
  const label = STATUS_LABELS[status] ?? status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full ${tone.badge} ${
        size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-2.5 py-1'
      }`}
    >
      <span
        className={`rounded-full ${tone.dot} ${size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2'} ${
          status === 'running' || status === 'pending' ? 'animate-pulse' : ''
        }`}
      />
      {label}
    </span>
  );
}
