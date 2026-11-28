interface BackendStatusBadgeProps {
  status: 'checking' | 'connected' | 'offline';
  labels: {
    checking: string;
    connected: string;
    offline: string;
  };
}

export function BackendStatusBadge({ status, labels }: BackendStatusBadgeProps) {
  const styles = {
    checking: 'border-amber-200 bg-amber-50 text-amber-800',
    connected: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    offline: 'border-rose-200 bg-rose-50 text-rose-800',
  };

  const dotStyles = {
    checking: 'bg-amber-500',
    connected: 'bg-emerald-500',
    offline: 'bg-rose-500',
  };

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${styles[status]}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotStyles[status]}`} aria-hidden="true" />
      <span>{labels[status]}</span>
    </div>
  );
}

