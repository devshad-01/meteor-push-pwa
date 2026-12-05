import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTracker } from 'meteor/react-meteor-data';
import { Meteor } from 'meteor/meteor';
import { useNotificationStore } from '../stores/notificationStore';
import { useTrackingStore } from '../stores/trackingStore';
import { Notifications } from '../api/collections';
import { useNotificationsSync } from '../stores/useNotificationsSync';

const when = (value: string | number | Date) =>
  new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const NotificationCenter: React.FC = () => {
  useNotificationsSync();
  const navigate = useNavigate();
  const { markAsRead, markAllAsRead, removeNotification, clearAll } = useNotificationStore();
  const { trackPageView, trackUserAction } = useTrackingStore();

  const { notifications, isLoading } = useTracker(() => {
    const handle = Meteor.subscribe('notifications');
    return {
      isLoading: !handle.ready(),
      notifications: Notifications.find({}, { sort: { createdAt: -1 } }).fetch(),
    };
  }, []);

  useEffect(() => {
    trackPageView('/notifications');
  }, [trackPageView]);

  const handleMarkAsRead = (notificationId: string) => {
    trackUserAction('mark_notification_read', { notificationId });
    markAsRead(notificationId);
  };

  const handleMarkAllAsRead = () => {
    trackUserAction('mark_all_notifications_read');
    markAllAsRead();
  };

  const handleRemove = (notificationId: string) => {
    trackUserAction('remove_notification', { notificationId });
    removeNotification(notificationId);
  };

  const handleClearAll = () => {
    trackUserAction('clear_all_notifications');
    clearAll();
  };

  const unread = notifications.filter((n) => !n.read).length;
  const allRead = notifications.length === 0 || unread === 0;

  return (
    <div className="shell">
      <div className="card">
        <header className="topbar">
          <div>
            <h1 className="page-title">Notifications</h1>
            <span className="identity-label">
              {notifications.length} total &middot; {unread} unread
            </span>
          </div>
          <div className="toolbar">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="btn btn-sm"
            >
              Dashboard
            </button>
          </div>
        </header>

        <div className="bulk-actions">
          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={allRead}
            className="btn btn-sm"
          >
            Mark all read
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            disabled={notifications.length === 0}
            className="btn btn-sm"
          >
            Clear all
          </button>
        </div>

        {isLoading ? (
          <p className="empty">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <p className="empty">
            No notifications yet. They will appear here as they arrive.
          </p>
        ) : (
          <ul className="feed">
            {notifications.map((notification) => (
              <li
                key={notification._id}
                className={`feed-item${notification.read ? ' is-read' : ''}`}
              >
                <span
                  className={`rail priority-${notification.priority || 'normal'}`}
                  aria-hidden="true"
                />
                <div className="feed-body">
                  <div className="feed-head">
                    <h2 className="feed-title">{notification.title}</h2>
                    <div className="feed-controls">
                      {!notification.read && (
                        <button
                          type="button"
                          onClick={() => handleMarkAsRead(notification._id!)}
                          className="btn-link"
                        >
                          Mark read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemove(notification._id!)}
                        className="btn-link is-danger"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <p className="feed-text">{notification.body}</p>

                  <div className="feed-meta">
                    <span className="tag">{notification.priority}</span>
                    <span className="tag">{notification.type}</span>
                    <span>{when(notification.createdAt)}</span>
                    {notification.read && notification.readAt && (
                      <span>Read {when(notification.readAt)}</span>
                    )}
                  </div>

                  {notification.actions && notification.actions.length > 0 && (
                    <div className="feed-actions">
                      {notification.actions.map((action: any, actionIndex: number) => (
                        <button
                          key={actionIndex}
                          type="button"
                          onClick={() =>
                            trackUserAction('notification_action', {
                              action: action.action,
                              notificationId: notification._id,
                            })
                          }
                          className="btn btn-sm"
                        >
                          {action.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
