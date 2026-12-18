import type { ActivityEvent } from '@/shared/types';
import { EVENT_LABELS } from '@/shared/constants';
import { formatRelativeTime } from '@/shared/utils';

interface ActivityItemProps {
  event: ActivityEvent;
  onProjectClick?: (permalink: string) => void;
}

function humanizeEvent(event: string): string {
  return event
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Maps event types to DeployHQ-style badge colors */
function getEventBadgeClasses(event: string): { bg: string; text: string; dot: string } {
  if (event.includes('completed') || event.includes('success')) {
    return { bg: 'bg-success-soft', text: 'text-success-fg', dot: 'bg-success-dot' };
  }
  if (event.includes('failed') || event.includes('error')) {
    return { bg: 'bg-danger-soft', text: 'text-danger-fg', dot: 'bg-danger-dot' };
  }
  if (event.includes('running') || event.includes('started')) {
    return { bg: 'bg-info-soft', text: 'text-info-fg', dot: 'bg-info-dot' };
  }
  if (event.includes('pending') || event.includes('queued')) {
    return { bg: 'bg-warning-soft', text: 'text-warning-fg', dot: 'bg-warning-dot' };
  }
  if (event.includes('cancelled') || event.includes('aborted')) {
    return { bg: 'bg-neutral-soft-strong', text: 'text-neutral-fg', dot: 'bg-neutral-dot' };
  }
  if (event.includes('preview')) {
    return { bg: 'bg-accent-soft', text: 'text-accent-fg', dot: 'bg-accent-dot' };
  }
  return { bg: 'bg-neutral-soft-strong', text: 'text-neutral-fg', dot: 'bg-neutral-dot' };
}

export default function ActivityItem({ event, onProjectClick }: ActivityItemProps) {
  const label = EVENT_LABELS[event.event] ?? humanizeEvent(event.event);
  const badge = getEventBadgeClasses(event.event);
  const servers = Array.isArray(event.properties.servers)
    ? (event.properties.servers as unknown[]).filter((s): s is string => typeof s === 'string').join(', ')
    : '';

  return (
    <li className="px-4 py-2.5 flex items-start gap-3">
      {/* Left: colored badge */}
      <div className="shrink-0 mt-0.5">
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
          {label}
        </span>
      </div>

      {/* Right column */}
      <div className="flex-1 min-w-0 flex flex-col items-end">
        <p className="text-xs text-fg-muted truncate max-w-full">
          {onProjectClick ? (
            <button
              onClick={() => onProjectClick(event.project.permalink)}
              className="text-fg-link hover:text-fg-link-hover hover:underline font-medium"
            >
              {event.project.name}
            </button>
          ) : (
            <span className="font-medium">{event.project.name}</span>
          )}
          {servers && <span className="text-fg-muted"> &middot; {servers}</span>}
        </p>
        <p className="text-xs text-fg-muted mt-0.5">
          {event.user} &middot; {formatRelativeTime(event.created_at)}
        </p>
      </div>
    </li>
  );
}
