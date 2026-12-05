import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { useAuthStore } from '../stores/authStore';
import { useNotificationStore } from '../stores/notificationStore';
import { useTrackingStore } from '../stores/trackingStore';
import { OnlineUsers } from '../api/collections';
import { MinimalNotificationManager } from './MinimalNotificationManager';
import { PWAInstaller } from './PWAInstaller';
import { showSuccessToast, showErrorToast } from '../stores/notificationStore';
import { useNotificationsSync } from '../stores/useNotificationsSync';
import { BroadcastIcon, ProfileIcon, BellIcon, LogoutIcon } from './icons';

const initials = (name?: string) =>
  (name || '?').trim().slice(0, 2);

const timeOf = (value: string | number | Date) =>
  new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const UltraCompactDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { notifications, unreadCount } = useNotificationStore();
  const { trackPageView, trackUserAction } = useTrackingStore();
  const [onlineCount, setOnlineCount] = useState(0);
  const [sending, setSending] = useState(false);

  useTracker(() => {
    const notificationsSub = Meteor.subscribe('notifications');
    const onlineUsersSub = Meteor.subscribe('onlineUsers');

    if (notificationsSub.ready() && onlineUsersSub.ready()) {
      setOnlineCount(OnlineUsers.find({}).count());
    }

    return {};
  }, [user?._id]);

  useEffect(() => {
    trackPageView('/dashboard');
  }, []);

  useNotificationsSync();

  const sendBroadcast = async () => {
    setSending(true);
    try {
      trackUserAction('broadcast_sent');
      await Meteor.callAsync('notifications.sendBroadcast', {
        title: 'Broadcast',
        body: `Message from ${user?.username || 'Admin'}`,
        priority: 'normal',
      });
      showSuccessToast('Broadcast sent to all users');
    } catch (error) {
      console.error('Broadcast error:', error);
      showErrorToast('Failed to send broadcast');
    } finally {
      setSending(false);
    }
  };

  const stats = [
    { value: onlineCount, label: 'Online' },
    { value: notifications.length, label: 'Total' },
    { value: unreadCount, label: 'Unread' },
  ];

  const recent = notifications.slice(0, 4);

  return (
    <div className="shell">
      <div className="card">
        <header className="topbar">
          <div className="identity">
            <span className="avatar" aria-hidden="true">
              {initials(user?.username)}
            </span>
            <span style={{ minWidth: 0 }}>
              <span className="identity-name">{user?.username || 'Account'}</span>
              <span className="identity-label">Signed in</span>
            </span>
          </div>
          <div className="toolbar">
            <PWAInstaller />
            <button
              type="button"
              onClick={logout}
              className="btn btn-icon danger"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogoutIcon />
            </button>
          </div>
        </header>

        <MinimalNotificationManager />

        <div className="stat-grid">
          {stats.map((stat) => (
            <div key={stat.label} className="stat">
              <span className="stat-value">{stat.value}</span>
              <span className="stat-label">{stat.label}</span>
            </div>
          ))}
        </div>

        <div className="action-grid">
          <button
            type="button"
            onClick={sendBroadcast}
            disabled={sending}
            className="action"
          >
            <BroadcastIcon />
            {sending ? 'Sending' : 'Broadcast'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="action"
          >
            <ProfileIcon />
            Profile
          </button>
          <button
            type="button"
            onClick={() => navigate('/notifications')}
            className="action"
          >
            <BellIcon />
            Alerts
            {unreadCount > 0 && (
              <span className="badge" aria-label={`${unreadCount} unread`}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </div>

        <h2 className="section-title">Recent</h2>
        {recent.length > 0 ? (
          <div className="list">
            {recent.map((notification) => (
              <div
                key={notification._id}
                className={`list-item${notification.read ? ' is-read' : ''}`}
              >
                <span className="dot" aria-hidden="true" />
                <span className="list-title">{notification.title}</span>
                <span className="list-meta">{timeOf(notification.createdAt)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty">No notifications yet.</p>
        )}
      </div>
    </div>
  );
};
