'use client';

import { useOfflineStatus } from '@/lib/offline';
import { Check } from './Icons';

export default function OfflineBadge() {
  const s = useOfflineStatus();
  if (s.state === 'unsupported' || s.state === 'error') return null;

  const pct = s.total ? Math.min(100, Math.round((s.done / s.total) * 100)) : 0;

  if (s.state === 'complete') {
    return (
      <span className="offline-badge">
        <Check size={13} /> Available offline
      </span>
    );
  }

  return (
    <span className="offline-badge" aria-live="polite">
      Saving for offline
      <span className="bar">
        <i style={{ width: `${pct}%` }} />
      </span>
      {pct}%
    </span>
  );
}
