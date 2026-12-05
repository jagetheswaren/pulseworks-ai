import { PRIORITY_STYLES, STATUS_STYLES } from '../../utils/constants';

export function StatusBadge({ status, useChipLabel = false }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${style.bg} ${style.text}`}
    >
      {useChipLabel ? style.chipLabel : style.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${style.bg} ${style.text}`}
    >
      <span className={`w-2 h-2 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

export function RoleBadge({ role }) {
  const isAdmin = role === 'admin';
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
        isAdmin ? 'bg-ink text-white' : 'bg-lavender-soft text-ink'
      }`}
    >
      {isAdmin ? 'Admin' : 'Member'}
    </span>
  );
}
