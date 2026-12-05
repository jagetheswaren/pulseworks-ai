import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { activityService } from '../../services/endpoints';
import { useSocket } from '../../context/SocketContext';
import Avatar from '../ui/Avatar';
import { Skeleton } from '../ui/Skeleton';
import { formatRelative } from '../../utils/formatDate';

export default function ActivityFeedColumn({ limit = 15 }) {
  const { socket } = useSocket();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    activityService
      .list({ limit })
      .then((res) => {
        if (mounted) setActivities(res.data?.activities || []);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [limit]);

  useEffect(() => {
    if (!socket) return undefined;
    const onNewActivity = (entry) => {
      setActivities((prev) => [entry, ...prev].slice(0, limit));
    };
    socket.on('activity_created', onNewActivity);
    return () => socket.off('activity_created', onNewActivity);
  }, [socket, limit]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Activity className="w-4 h-4" />
          Activity feed
        </h2>
        <span className="text-[11px] text-muted">Live</span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="flex items-start gap-3">
              <Skeleton className="w-8 h-8 rounded-full shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : activities.length === 0 ? (
        <div className="rounded-card bg-sand p-4 text-xs text-muted text-center">
          No recent workspace activity yet.
        </div>
      ) : (
        <ul className="space-y-3">
          {activities.map((item) => (
            <li
              key={item._id}
              className="flex items-start gap-3 p-2.5 rounded-2xl bg-white border border-line"
            >
              <Avatar name={item.user?.name || 'System'} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-ink leading-snug break-words">{item.description}</p>
                <p className="text-[11px] text-muted mt-1">{formatRelative(item.timestamp)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
