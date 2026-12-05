import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { useAuthStore } from '../stores/authStore';
import { useTrackingStore } from '../stores/trackingStore';
import { showInfoToast } from '../stores/notificationStore';
import { LogoutIcon } from './icons';

export const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { trackPageView, trackUserAction } = useTrackingStore();

  useTracker(() => Meteor.subscribe('userData'), []);

  useEffect(() => {
    trackPageView('/profile');
  }, [trackPageView]);

  const handleLogout = () => {
    trackUserAction('logout_from_profile');
    showInfoToast('Logging out...', 2000);
    logout();
  };

  const email = user?.emails?.[0];

  const rows = [
    { key: 'Username', value: user?.username || 'Not set' },
    { key: 'Email', value: email?.address || 'Not set' },
    {
      key: 'Created',
      value: user?.createdAt
        ? new Date(user.createdAt).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })
        : 'Unknown',
    },
    { key: 'User ID', value: user?._id || 'Unknown', mono: true },
  ];

  return (
    <div className="shell">
      <div className="card">
        <header className="topbar">
          <div>
            <h1 className="page-title">Profile</h1>
            <span className="identity-label">Your account</span>
          </div>
          <div className="toolbar">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="btn btn-sm"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-icon danger"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogoutIcon />
            </button>
          </div>
        </header>

        <h2 className="section-title">Account</h2>
        <dl className="meta-list">
          {rows.map((row) => (
            <div key={row.key} className="meta-row">
              <dt className="meta-key">{row.key}</dt>
              <dd className={`meta-value${row.mono ? ' is-mono' : ''}`}>
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        {email && (
          <p className="meta-foot">
            <span className={`pill${email.verified ? ' is-ok' : ' is-warn'}`}>
              {email.verified ? 'Email verified' : 'Email not verified'}
            </span>
          </p>
        )}
      </div>
    </div>
  );
};
