import React, { useState, useRef, useEffect } from 'react';
import { Meteor } from 'meteor/meteor';
import { Accounts } from 'meteor/accounts-base';
import { useAuthStore } from '../stores/authStore';
import { showSuccessToast, showErrorToast, showWarningToast, showInfoToast } from '../stores/notificationStore';

interface LoginProps {
  onLoginSuccess?: () => void;
}

const MAX_ATTEMPTS = 5;

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');

  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { isLoading, setLoading, incrementLoginAttempts, resetLoginAttempts, loginAttempts } = useAuthStore();

  useEffect(() => {
    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
    };
  }, []);

  const setLoadingState = (loading: boolean, minDuration = 500) => {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
    }

    setLoading(loading);

    if (loading && minDuration > 0) {
      loadingTimeoutRef.current = setTimeout(() => {
        // Keeps the loading state visible long enough to read.
      }, minDuration);
    }
  };

  const handleInputChange = (setter: (value: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setter(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (loginAttempts >= MAX_ATTEMPTS) {
      showErrorToast('Too many login attempts. Please wait before trying again.', 8000);
      return;
    }

    setLoadingState(true);

    if (isLogin) {
      showInfoToast('Signing in...', 2000);

      try {
        await new Promise<void>((resolve, reject) => {
          Meteor.loginWithPassword(email, password, (err) => {
            if (err) {
              reject(err);
            } else {
              resolve();
            }
          });
        });

        resetLoginAttempts();
        setEmail('');
        setPassword('');
        showSuccessToast('Welcome back.', 3000);
        onLoginSuccess?.();
      } catch (err: any) {
        console.error('Login error:', err);
        incrementLoginAttempts();
        showErrorToast(`Login failed: ${err.message || 'Unknown error'}`, 6000);
      } finally {
        setTimeout(() => setLoadingState(false), 100);
      }
    } else {
      if (password !== confirmPassword) {
        setLoadingState(false);
        showWarningToast('Passwords do not match', 4000);
        return;
      }

      if (password.length < 6) {
        setLoadingState(false);
        showWarningToast('Password must be at least 6 characters', 4000);
        return;
      }

      showInfoToast('Creating your account...', 2000);

      const options: any = {
        email: email.trim(),
        password,
      };

      if (username.trim()) {
        options.username = username.trim();
      }

      try {
        await new Promise<void>((resolve, reject) => {
          Accounts.createUser(options, (err) => {
            if (err) {
              reject(err);
            } else {
              resolve();
            }
          });
        });

        resetForm();
        showSuccessToast('Account created. Welcome.', 4000);
        onLoginSuccess?.();
      } catch (err: any) {
        console.error('Account creation error:', err);
        let errorMessage = 'Account creation failed';

        if (err && typeof err === 'object') {
          if ('reason' in err && err.reason) {
            errorMessage = err.reason;
          } else if ('message' in err && err.message) {
            errorMessage = err.message;
          }
        }

        showErrorToast(`Account creation failed: ${errorMessage}`, 6000);
      } finally {
        setTimeout(() => setLoadingState(false), 100);
      }
    }
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setUsername('');
    setLoading(false);

    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    resetForm();
  };

  return (
    <div className="auth">
      <div className="shell">
        <div className="card">
          <div className="auth-head">
            <h1 className="auth-title">{isLogin ? 'Sign in' : 'Create account'}</h1>
            <p className="auth-sub">
              {isLogin
                ? 'Use your email and password to continue.'
                : 'Set up an account to receive push notifications.'}
            </p>
          </div>

          {isLoading && (
            <div className="notice notice-info" role="status">
              <span className="spinner" />{' '}
              {isLogin ? 'Signing in...' : 'Creating account...'}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <div className="field">
                <label className="label" htmlFor="username">
                  Username <span className="optional">(optional)</span>
                </label>
                <input
                  id="username"
                  className="input"
                  type="text"
                  value={username}
                  onChange={handleInputChange(setUsername)}
                  autoComplete="username"
                  placeholder="How others will see you"
                />
              </div>
            )}

            <div className="field">
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email"
                className="input"
                type="email"
                value={email}
                onChange={handleInputChange(setEmail)}
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </div>

            <div className="field">
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password"
                className="input"
                type="password"
                value={password}
                onChange={handleInputChange(setPassword)}
                required
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                placeholder={isLogin ? 'Your password' : 'At least 6 characters'}
              />
            </div>

            {!isLogin && (
              <div className="field">
                <label className="label" htmlFor="confirm">Confirm password</label>
                <input
                  id="confirm"
                  className="input"
                  type="password"
                  value={confirmPassword}
                  onChange={handleInputChange(setConfirmPassword)}
                  required
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                />
              </div>
            )}

            <button type="submit" disabled={isLoading} className="btn btn-primary btn-block">
              {isLoading
                ? (isLogin ? 'Signing in...' : 'Creating account...')
                : (isLogin ? 'Sign in' : 'Create account')}
            </button>
          </form>

          <div className="auth-foot">
            <button type="button" onClick={toggleMode} className="btn-link">
              {isLogin
                ? "Don't have an account? Sign up"
                : 'Already have an account? Sign in'}
            </button>
          </div>

          {loginAttempts > 0 && (
            <div className="notice notice-warn" role="status" style={{ marginTop: 16, marginBottom: 0 }}>
              Failed attempts: {loginAttempts} of {MAX_ATTEMPTS}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
