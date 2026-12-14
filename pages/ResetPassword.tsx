import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { Logo } from '../components/Logo';
import { supabase } from '../services/supabase';
import { updatePassword, EMAIL_LINK_STORAGE_KEY } from '../services/auth';
import { useAuth } from '../context/AuthContext';

/** sessionStorage key where index.tsx keeps the tokens from a password-reset link. */
export const RECOVERY_STORAGE_KEY = 'counsy_recovery';

/**
 * Password reset links land on the site root with tokens in the URL hash
 * (`/#access_token=...&type=recovery`), which clashes with hash routing.
 * Call this before the app renders: it moves the tokens into sessionStorage
 * and switches the URL to the Reset Password page.
 */
export const captureRecoveryLink = () => {
  const hash = window.location.hash;
  const hasTokens = hash.includes('access_token=');
  const isAuthError = hash.includes('error_description=');
  if (!hasTokens && !isAuthError) return;

  const params = new URLSearchParams(hash.slice(hash.lastIndexOf('#') + 1));
  // Password reset links open the Reset Password page. Everything else (sign-up
  // verification, email change, expired links) finishes on the login page.
  const isRecovery = params.get('type') === 'recovery';
  try {
    sessionStorage.setItem(
      isRecovery ? RECOVERY_STORAGE_KEY : EMAIL_LINK_STORAGE_KEY,
      JSON.stringify({
        access_token: params.get('access_token'),
        refresh_token: params.get('refresh_token'),
        error: params.get('error_description'),
      })
    );
  } catch {
    // sessionStorage unavailable (private mode); Supabase may still pick up the session itself
  }
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${isRecovery ? '#/reset-password' : '#/auth?verified=true'}`
  );
};

type Status = 'checking' | 'ready' | 'invalid' | 'done';

const ResetPassword: React.FC = () => {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState<Status>('checking');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const establishSession = async () => {
      let stored: { access_token?: string; refresh_token?: string; error?: string } | null = null;
      try {
        const raw = sessionStorage.getItem(RECOVERY_STORAGE_KEY);
        sessionStorage.removeItem(RECOVERY_STORAGE_KEY);
        stored = raw ? JSON.parse(raw) : null;
      } catch {
        stored = null;
      }

      if (stored?.error) {
        setError(stored.error.replace(/\+/g, ' '));
        setStatus('invalid');
        return;
      }

      if (stored?.access_token && stored.refresh_token) {
        await supabase.auth.setSession({
          access_token: stored.access_token,
          refresh_token: stored.refresh_token,
        });
      }

      const { data: { session } } = await supabase.auth.getSession();
      setStatus(session ? 'ready' : 'invalid');
    };
    establishSession();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Your new password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setSaving(true);
    const result = await updatePassword(password);
    setSaving(false);
    if (!result.success) {
      setError(result.message || 'Could not update your password.');
      return;
    }
    setStatus('done');
    await refreshUser();
    setTimeout(() => navigate('/home'), 1500);
  };

  const inputClass = 'input pl-11';

  return (
    <AuthShell backTo="/auth">
        <div className="w-full">
          <Logo size={44} className="mb-6 lg:hidden" />
          <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-white sm:text-4xl mb-2">Set a new password</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-8">Choose a password you haven't used here before.</p>

          {status === 'checking' && (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 text-teal-500 animate-spin" />
            </div>
          )}

          {status === 'invalid' && (
            <div className="space-y-6">
              <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-2xl flex items-start gap-3 text-sm font-medium">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <span>{error ? `${error.replace(/\.$/, '')}.` : 'This reset link is invalid or has expired.'} Please request a new one from the login page.</span>
              </div>
              <button
                onClick={() => navigate('/auth')}
                className="btn-primary w-full py-4"
              >
                Back to login
              </button>
            </div>
          )}

          {status === 'done' && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-2xl flex items-center gap-3 text-sm font-medium">
              <CheckCircle size={18} />
              Password updated! Taking you to Counsy…
            </div>
          )}

          {status === 'ready' && (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-2xl flex items-center gap-3 text-sm font-medium">
                  <AlertCircle size={18} />
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="new-password" className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 ml-1">New password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                    placeholder="At least 6 characters"
                    required
                  />
                </div>
              </div>
              <div>
                <label htmlFor="confirm-password" className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 ml-1">Confirm new password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className={inputClass}
                    placeholder="Type it again"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary w-full py-4"
              >
                {saving ? 'Saving…' : 'Update password'}
              </button>
            </form>
          )}
        </div>
    </AuthShell>
  );
};

export default ResetPassword;
