export const TASK_STATUSES = [
  { value: 'pending', label: 'Pending', chipLabel: 'To do' },
  { value: 'in_progress', label: 'In Progress', chipLabel: 'Doing' },
  { value: 'completed', label: 'Completed', chipLabel: 'Done' },
];

export const TASK_PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const STATUS_STYLES = {
  pending: {
    label: 'Pending',
    chipLabel: 'To do',
    bg: 'bg-peach-soft',
    fill: 'bg-peach',
    text: 'text-ink',
    border: 'border-peach',
  },
  in_progress: {
    label: 'In Progress',
    chipLabel: 'Doing',
    bg: 'bg-lavender-soft',
    fill: 'bg-lavender',
    text: 'text-ink',
    border: 'border-lavender',
  },
  completed: {
    label: 'Completed',
    chipLabel: 'Done',
    bg: 'bg-mint-soft',
    fill: 'bg-mint',
    text: 'text-ink',
    border: 'border-mint',
  },
};

export const PRIORITY_STYLES = {
  low: {
    label: 'Low',
    bg: 'bg-sand',
    text: 'text-ink',
    dot: 'bg-muted',
  },
  medium: {
    label: 'Medium',
    bg: 'bg-amber-soft',
    text: 'text-ink',
    dot: 'bg-amber',
  },
  high: {
    label: 'High',
    bg: 'bg-coral-soft',
    text: 'text-ink',
    dot: 'bg-coral',
  },
};

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_UPLOAD_TYPES = ['image/png', 'image/jpeg', 'application/pdf'];
export const ALLOWED_UPLOAD_EXT_LABEL = 'PNG, JPG, or PDF (max 5 MB)';
