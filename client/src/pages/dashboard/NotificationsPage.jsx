import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { EmptyState } from '../../components/Feedback';
import { timeAgo } from '../../utils/formatters';

export const NotificationsPage = () => {
  const {
    notifications,
    unreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button type="button" onClick={markAllAsRead} className="btn-secondary !py-2 text-xs">
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will be notified about barter requests, messages, trade updates, and reviews."
        />
      ) : (
        <div className="card divide-y divide-slate-100 overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`flex items-start gap-4 p-4 transition ${
                n.isRead ? 'bg-white' : 'bg-brand-50/40'
              }`}
            >
              <div
                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                  n.isRead ? 'bg-slate-200' : 'bg-brand-600'
                }`}
              />
              <Link
                to={n.link || '/notifications'}
                onClick={() => {
                  if (!n.isRead) markAsRead(n._id);
                }}
                className="min-w-0 flex-1"
              >
                <p className="text-sm font-bold text-slate-900">{n.title}</p>
                <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                <p className="mt-1 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
              </Link>
              <button
                type="button"
                onClick={() => deleteNotification(n._id)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label="Delete notification"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
