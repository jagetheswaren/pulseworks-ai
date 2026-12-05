import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { CheckCircle2, Clock, Layers, ListTodo, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { taskService, uploadService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { StatTileSkeleton, TaskCardSkeleton } from '../../components/ui/Skeleton';
import StatTile from '../../components/dashboard/StatTile';
import ActivityFeedColumn from '../../components/dashboard/ActivityFeedColumn';
import TaskCard from '../../components/tasks/TaskCard';
import TaskForm from '../../components/tasks/TaskForm';

const QUICK_FILTERS = [
  { label: 'All', value: '' },
  { label: 'To do', value: 'pending' },
  { label: 'Doing', value: 'in_progress' },
  { label: 'Done', value: 'completed' },
];

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const { socket } = useSocket();
  const [stats, setStats] = useState(null);
  const [recentTasks, setRecentTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const [statsRes, tasksRes] = await Promise.all([
        taskService.stats(),
        taskService.list({ status: statusFilter, limit: 6, sortBy: 'updatedAt', sortOrder: 'desc' }),
      ]);
      setStats(statsRes.data.stats);
      setRecentTasks(tasksRes.data.tasks || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadDashboard();
    socket.on('task_created', refresh);
    socket.on('task_updated', refresh);
    socket.on('task_assigned', refresh);
    socket.on('task_completed', refresh);
    return () => {
      socket.off('task_created', refresh);
      socket.off('task_updated', refresh);
      socket.off('task_assigned', refresh);
      socket.off('task_completed', refresh);
    };
  }, [socket, loadDashboard]);

  const handleCreateTask = async (payload, file) => {
    const res = await taskService.create(payload);
    const createdTask = res.data.task;
    if (file) {
      try {
        await uploadService.uploadToTask(createdTask._id, file);
      } catch (uploadErr) {
        toast.error(extractErrorMessage(uploadErr, 'Task created, but attachment upload failed'));
      }
    }
    toast.success('Task created!');
    setCreateOpen(false);
    loadDashboard();
  };

  const firstName = user?.name?.split(' ')[0] || 'there';
  const todayFormatted = format(new Date(), 'EEEE, d MMMM yyyy');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-muted">{todayFormatted}</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink mt-0.5">Hello, {firstName}</h1>
          <p className="text-xs text-muted mt-1">
            {isAdmin ? 'Workspace-wide task overview' : 'Your assigned and created tasks'}
          </p>
        </div>

        <Button variant="ink" onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          New Task
        </Button>
      </div>

      {/* Stats Grid */}
      {loading && !stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <StatTileSkeleton key={n} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile
            label="Total Tasks"
            count={stats?.total ?? 0}
            icon={Layers}
            tone="white"
            subtitle={stats?.overdue ? `${stats.overdue} overdue` : 'All tracked'}
          />
          <StatTile label="Pending" count={stats?.pending ?? 0} icon={ListTodo} tone="peach" subtitle="To do" />
          <StatTile label="In Progress" count={stats?.in_progress ?? 0} icon={Clock} tone="lavender" subtitle="Doing" />
          <StatTile label="Completed" count={stats?.completed ?? 0} icon={CheckCircle2} tone="mint" subtitle="Done" />
        </div>
      )}

      {/* Quick Filters & Recent Tasks */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">Recent tasks</h2>
          <div className="flex flex-wrap items-center gap-2">
            {QUICK_FILTERS.map((chip) => (
              <Chip
                key={chip.label}
                active={statusFilter === chip.value}
                onClick={() => setStatusFilter(chip.value)}
              >
                {chip.label}
              </Chip>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-card bg-coral-soft border border-coral/30 p-4 text-sm text-ink">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <TaskCardSkeleton key={n} />
            ))}
          </div>
        ) : recentTasks.length === 0 ? (
          <EmptyState
            title="No tasks found"
            description="Create a new task or adjust your status filter to get started."
            action={
              <Button variant="ink" onClick={() => setCreateOpen(true)}>
                <Plus className="w-4 h-4" />
                Create Task
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentTasks.map((task) => (
              <TaskCard key={task._id} task={task} useChipStatusLabels />
            ))}
          </div>
        )}
      </div>

      {/* Activity Feed for mobile/tablet (< xl) */}
      <div className="xl:hidden pt-2">
        <ActivityFeedColumn limit={8} />
      </div>

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="New Task">
        <TaskForm
          onSubmitTask={handleCreateTask}
          onCancel={() => setCreateOpen(false)}
          submitLabel="Save task"
          allowInitialAttachment
        />
      </Modal>
    </div>
  );
}
