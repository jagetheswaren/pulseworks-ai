import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { notificationService } from '../services/endpoints';

const SocketContext = createContext(null);

const rawSocketUrl = (import.meta.env.VITE_SOCKET_URL || '').trim().replace(/\/+$/, '');
const SOCKET_URL = rawSocketUrl || (import.meta.env.DEV ? 'http://localhost:5000' : '');

export const SocketProvider = ({ children }) => {
  const { user, logout } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const res = await notificationService.list({ limit: 1 });
      setUnreadNotifications(res.data?.unreadCount || 0);
    } catch {
      // ignore background error
    }
  }, [user]);

  useEffect(() => {
    if (!user || !SOCKET_URL) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      setConnected(false);
      setOnlineUserIds([]);
      setUnreadNotifications(0);
      return;
    }

    refreshUnreadCount();

    const s = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    s.on('connect', () => {
      setConnected(true);
    });

    s.on('disconnect', () => {
      setConnected(false);
    });

    s.on('online_users', (ids) => {
      setOnlineUserIds(Array.isArray(ids) ? ids : []);
    });

    s.on('user_online', ({ userId }) => {
      setOnlineUserIds((prev) => (prev.includes(userId) ? prev : [...prev, userId]));
    });

    s.on('user_offline', ({ userId }) => {
      setOnlineUserIds((prev) => prev.filter((id) => id !== userId));
    });

    s.on('new_notification', (notification) => {
      setUnreadNotifications((prev) => prev + 1);
      toast(notification?.title || 'New notification', {
        icon: '🔔',
      });
    });

    s.on('account_deactivated', () => {
      toast.error('Your account was deactivated by an administrator.');
      logout();
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        onlineUserIds,
        unreadNotifications,
        setUnreadNotifications,
        refreshUnreadCount,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
