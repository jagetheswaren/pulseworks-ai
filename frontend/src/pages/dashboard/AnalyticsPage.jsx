import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, CheckCircle2, Clock, Layers, ListTodo } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { taskService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import StatTile from '../../components/dashboard/StatTile';
import { StatTileSkeleton, Skeleton } from '../../components/ui/Skeleton';

export default function AnalyticsPage() {
  const { isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    taskService
      .stats()
      .then((res) => setStats(res.data.stats))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load analytics')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <StatTileSkeleton key={n} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72 rounded-card" />
          <Skeleton className="h-72 rounded-card" />
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="rounded-card bg-coral-soft p-6 text-sm text-ink">{error}</div>;
  }

  const statusData = [
    { name: 'Pending', value: stats?.pending || 0, color: '#F6A57C' },
    { name: 'In Progress', value: stats?.in_progress || 0, color: '#B9A4F2' },
    { name: 'Completed', value: stats?.completed || 0, color: '#8FD3B6' },
  ];

  const priorityData = [
    { name: 'Low', count: stats?.byPriority?.low || 0, color: '#8A8F98' },
    { name: 'Medium', count: stats?.byPriority?.medium || 0, color: '#F5C26B' },
    { name: 'High', count: stats?.byPriority?.high || 0, color: '#F2616B' },
  ];

  const memberData = stats?.byMember || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Analytics</h1>
        <p className="text-xs text-muted mt-0.5">
          {isAdmin
            ? 'Live workspace distribution by status, priority, and assignee'
            : 'Live distribution across your assigned and created tasks'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatTile label="Total Tasks" count={stats?.total} icon={Layers} tone="white" />
        <StatTile label="Pending" count={stats?.pending} icon={ListTodo} tone="peach" />
        <StatTile label="In Progress" count={stats?.in_progress} icon={Clock} tone="lavender" />
        <StatTile label="Completed" count={stats?.completed} icon={CheckCircle2} tone="mint" />
        <StatTile label="Overdue" count={stats?.overdue} icon={AlertCircle} tone="coral" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="bg-white rounded-card border border-line p-6">
          <h2 className="text-base font-semibold text-ink mb-4">Tasks by status</h2>
          {stats?.total === 0 ? (
            <p className="text-xs text-muted py-16 text-center">No task data available yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-4 mt-2">
            {statusData.map((item) => (
              <div key={item.name} className="flex items-center gap-2 text-xs text-ink">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span>
                  {item.name}: <strong>{item.value}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="bg-white rounded-card border border-line p-6">
          <h2 className="text-base font-semibold text-ink mb-4">Tasks by priority</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E8EE" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#111111' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#8A8F98' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[12, 12, 0, 0]} barSize={48}>
                  {priorityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tasks by Member */}
      {memberData.length > 0 && (
        <div className="bg-white rounded-card border border-line p-6">
          <h2 className="text-base font-semibold text-ink mb-4">Tasks by assignee</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={memberData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E8EE" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#111111' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#8A8F98' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="pending" name="Pending" stackId="a" fill="#F6A57C" />
                <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="#B9A4F2" />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#8FD3B6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
