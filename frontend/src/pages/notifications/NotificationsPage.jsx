import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, MessageSquare, ShieldAlert, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { notificationService } from '../../services/endpoints';
import { useSocket } from '../../context/SocketContext';
import { extractErrorMessage } from '../../services/api';
import { formatRelative } from '../../utils/formatDate';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';

const FILTERS = [
  { label: 'All', value: '' },
  { label: 'Assigned', value: 'task_assigned' },
  { label: 'Updates', value: 'task_updated' },
  { label: 'Completed', value: 'task_completed' },
  { label: 'Messages', value: 'new_message' },
];

const getTypeIcon = (type) => {
  if (type === 'new_message') return MessageSquare;
  if (type === 'admin_event') return ShieldAlert;
  if (type === 'task_completed') return Sparkles;
  return Bell;
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { socket, setUnreadNotifications } = useSocket();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationService.list({ type: typeFilter });
      setNotifications(res.data?.notifications || []);
      const count = res.data?.unreadCount || 0;
      setUnreadCount(count);
      setUnreadNotifications(count);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load notifications'));
    } finally {
      setLoading(false);
    }
  }, [typeFilter, setUnreadNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!socket) return undefined;
    const onNew = (n) => {
      if (!typeFilter || n.type === typeFilter) {
        setNotifications((prev) => [n, ...prev]);
      }
      setUnreadCount((c) => c + 1);
    };
    socket.on('new_notification', onNew);
    return () => socket.off('new_notification', onNew);
  }, [socket, typeFilter]);

  const handleOpenNotification = async (item) => {
    if (!item.isRead) {
      try {
        await notificationService.markRead(item._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
        setUnreadNotifications((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    if (item.relatedTask?._id) {
      navigate(`/tasks/${item.relatedTask._id}`);
    } else if (item.type === 'new_message' && item.sender?._id) {
      navigate(`/chat/${item.sender._id}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      setUnreadNotifications(0);
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to mark notifications'));
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Notifications</h1>
          <p className="text-xs text-muted mt-0.5">{unreadCount} unread notification(s)</p>
        </div>

        {unreadCount > 0 && (
          <Button variant="soft" size="sm" onClick={handleMarkAllRead}>
            <CheckCheck className="w-4 h-4" />
            Mark all as read
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Chip key={f.label} active={typeFilter === f.value} onClick={() => setTypeFilter(f.value)}>
            {f.label}
          </Chip>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-20 w-full rounded-card" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          title="You're all caught up"
          description="Notifications for task assignments, updates, and direct messages appear here."
        />
      ) : (
        <ul className="space-y-3">
          {notifications.map((item) => {
            const Icon = getTypeIcon(item.type);
            return (
              <li key={item._id}>
                <button
                  type="button"
                  onClick={() => handleOpenNotification(item)}
                  className={`w-full text-left p-4 rounded-card border transition-colors flex items-start gap-4 ${
                    item.isRead
                      ? 'bg-white border-line hover:bg-sand/50'
                      : 'bg-peach-soft/35 border-peach hover:bg-peach-soft/50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-sand border border-line flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-ink" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink truncate">{item.title}</p>
                      {!item.isRead && <span className="w-2.5 h-2.5 rounded-full bg-coral shrink-0" />}
                    </div>
                    <p className="text-xs text-muted mt-0.5 line-clamp-2">{item.message}</p>
                    <p className="text-[11px] text-muted mt-1.5">{formatRelative(item.createdAt)}</p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
