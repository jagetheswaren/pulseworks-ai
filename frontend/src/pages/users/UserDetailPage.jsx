import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { userService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import { formatShortDate } from '../../utils/formatDate';
import Avatar from '../../components/ui/Avatar';
import { RoleBadge } from '../../components/ui/Badge';
import TaskCard from '../../components/tasks/TaskCard';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';

export default function UserDetailPage() {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([userService.get(id), userService.tasks(id)])
      .then(([userRes, tasksRes]) => {
        setUser(userRes.data.user);
        setTasks(tasksRes.data.tasks || []);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load user details')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-card" />
        <Skeleton className="h-48 w-full rounded-card" />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="space-y-4">
        <Link to="/users" className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
          <ArrowLeft className="w-4 h-4" /> Back to users
        </Link>
        <div className="rounded-card bg-coral-soft p-5 text-sm text-ink">{error || 'User not found'}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/users" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
        <ArrowLeft className="w-4 h-4" /> Back to user management
      </Link>

      <div className="bg-white rounded-card border border-line p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} size="lg" />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-ink">{user.name}</h1>
              <RoleBadge role={user.role} />
            </div>
            <p className="text-xs text-muted mt-0.5">{user.email}</p>
            <p className="text-[11px] text-muted mt-1">Joined {formatShortDate(user.createdAt)}</p>
          </div>
        </div>

        <span
          className={`self-start sm:self-center px-3.5 py-1.5 rounded-full text-xs font-medium ${
            user.isActive ? 'bg-mint-soft text-ink' : 'bg-coral-soft text-ink'
          }`}
        >
          {user.isActive ? 'Active Account' : 'Deactivated'}
        </span>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Assigned Tasks ({tasks.length})</h2>
        {tasks.length === 0 ? (
          <EmptyState
            title="No assigned tasks"
            description="This user currently has no tasks assigned to them."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tasks.map((task) => (
              <TaskCard key={task._id} task={task} useChipStatusLabels />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
