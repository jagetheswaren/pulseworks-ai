import { format, formatDistanceToNow, isPast, isValid } from 'date-fns';

export const formatShortDate = (dateValue) => {
  if (!dateValue) return 'No due date';
  const d = new Date(dateValue);
  if (!isValid(d)) return 'Invalid date';
  return format(d, 'dd MMM yyyy');
};

export const formatChipDate = (dateValue) => {
  if (!dateValue) return 'No date';
  const d = new Date(dateValue);
  if (!isValid(d)) return 'Invalid';
  return format(d, 'dd-MMM');
};

export const formatRelative = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (!isValid(d)) return '';
  return formatDistanceToNow(d, { addSuffix: true });
};

export const formatDateForInput = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (!isValid(d)) return '';
  return format(d, 'yyyy-MM-dd');
};

export const formatTimeOnly = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (!isValid(d)) return '';
  return format(d, 'HH:mm');
};

export const isTaskOverdue = (dueDate, status) => {
  if (!dueDate || status === 'completed') return false;
  const d = new Date(dueDate);
  if (!isValid(d)) return false;
  return isPast(d);
};
