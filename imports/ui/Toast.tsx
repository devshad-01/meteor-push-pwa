import React from 'react';
import { useNotificationStore, ToastNotification } from '../stores/notificationStore';

interface ToastProps {
  toast: ToastNotification;
  onRemove: (toastId: string) => void;
}

const Toast: React.FC<ToastProps> = ({ toast, onRemove }) => (
  <div className={`toast toast-${toast.type}`} role="status">
    <span className="toast-bar" aria-hidden="true" />
    <span className="toast-message">{toast.message}</span>
    <button
      type="button"
      onClick={() => onRemove(toast.id)}
      className="toast-close"
      aria-label="Dismiss"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  </div>
);

export const ToastContainer: React.FC = () => {
  const toasts = useNotificationStore(state => state.toasts);
  const removeToast = useNotificationStore(state => state.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map(toast => (
        <Toast key={toast.id} toast={toast} onRemove={removeToast} />
      ))}
    </div>
  );
};
