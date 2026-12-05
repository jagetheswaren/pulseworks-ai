import { Link } from 'react-router-dom';
import { Calendar, Paperclip, Sparkles } from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../ui/Badge';
import Avatar from '../ui/Avatar';
import { formatChipDate, isTaskOverdue } from '../../utils/formatDate';

export default function TaskCard({ task, useChipStatusLabels = false }) {
  const overdue = isTaskOverdue(task.dueDate, task.status);

  return (
    <Link
      to={`/tasks/${task._id}`}
      className="block bg-white rounded-card border border-line p-5 hover:border-ink/40 transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink line-clamp-2 leading-snug">{task.title}</h3>
        {task.assignedTo && <Avatar name={task.assignedTo.name} size="sm" />}
      </div>

      {task.description && (
        <p className="mt-2 text-xs text-muted line-clamp-2 leading-relaxed">{task.description}</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <StatusBadge status={task.status} useChipLabel={useChipStatusLabels} />
        <PriorityBadge priority={task.priority} />
      </div>

      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-xs text-muted">
        <span className={`inline-flex items-center gap-1.5 ${overdue ? 'text-coral font-medium' : ''}`}>
          <Calendar className="w-3.5 h-3.5" />
          {task.dueDate ? `Due ${formatChipDate(task.dueDate)}` : 'No due date'}
        </span>

        <div className="flex items-center gap-3">
          {task.aiSummary?.text && (
            <span className="inline-flex items-center gap-1 text-ink font-medium" title="AI Summary ready">
              <Sparkles className="w-3.5 h-3.5 text-lavender" />
              AI
            </span>
          )}
          {task.attachments?.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <Paperclip className="w-3.5 h-3.5" />
              {task.attachments.length}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
