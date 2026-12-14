import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import { Logo } from '../components/Logo';
import { Mail, Lock, User, Check, X, AlertCircle, CheckCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { signUp, signIn, handleEmailVerification, resendVerification, sendPasswordReset, normalizeUsername } from '../services/auth';
import { useAuth } from '../context/AuthContext';

const Auth: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  // Load the signed-in user into the app before opening it, so the protected pages see them
  const enterApp = async () => {
    await refreshUser();
    navigate('/home', { replace: true });
  };
  const [isLogin, setIsLogin] = useState(true);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Validation States
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [isCheckingUser, setIsCheckingUser] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showVerificationMessage, setShowVerificationMessage] = useState(false);

  // Check if user is coming back from an email link (verification or an expired link).
  // The link's tokens can only be used once, so handle them once per visit.
  const verificationHandled = useRef(false);
  useEffect(() => {
    if (searchParams.get('verified') !== 'true' || verificationHandled.current) return;
    verificationHandled.current = true;
    handleVerification();
  }, [searchParams]);

  const handleVerification = async () => {
    setIsLoading(true);
    const result = await handleEmailVerification();

    if (result.success) {
      setSuccess('Email verified successfully! Welcome to Counsy!');
      setTimeout(enterApp, 800);
    } else {
      setError(result.message || 'Email verification failed');
    }
    setIsLoading(false);
  };

  const handleForgotPassword = async () => {
    setError(null);
    setSuccess(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter your email address above, then tap "Forgot password?" again.');
      return;
    }
    setIsLoading(true);
    const result = await sendPasswordReset(email.trim());
    setIsLoading(false);
    if (result.success) {
      setSuccess(result.message!);
    } else {
      setError(result.message!);
    }
  };

  // Clear states when switching modes
  useEffect(() => {
    setError(null);
    setSuccess(null);
    setUsernameAvailable(null);
    setEmail('');
    setPassword('');
    setUsername('');
    setName('');
    setShowVerificationMessage(false);
  }, [isLogin]);

  // Username availability (only for registration). Uniqueness is still enforced by the database.
  useEffect(() => {
    if (isLogin || !username || username.length < 3) {
      setUsernameAvailable(null);
      setIsCheckingUser(false);
      return;
    }
    setIsCheckingUser(false);
    setUsernameAvailable(true);
  }, [username, isLogin]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    // Add a timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      setIsLoading(false);
      setError('Request timed out. Please try again.');
    }, 30000);

    try {
      if (isLogin) {
        const result = await signIn(email, password);
        clearTimeout(timeoutId);

        if (result.success) {
          setSuccess('Login successful! Redirecting...');
          setTimeout(enterApp, 600);
        } else {
          setError(result.message || 'Login failed');
        }
      } else {
        if (!usernameAvailable) {
          clearTimeout(timeoutId);
          setError('Username is not available');
          setIsLoading(false);
          return;
        }

        const result = await signUp(email, password, username, name || username);
        clearTimeout(timeoutId);

        if (result.success) {
          if (result.requiresVerification) {
            setShowVerificationMessage(true);
            setSuccess(result.message || 'Please check your email for verification link.');
          } else {
            setSuccess('Account created successfully! Redirecting...');
            setTimeout(enterApp, 800);
          }
        } else {
          setError(result.message || 'Registration failed');
        }
      }
    } catch (err: any) {
      clearTimeout(timeoutId);
      console.error('Auth error:', err);
      setError(err.message || 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const submitDisabled = (!isLogin && !usernameAvailable) || isLoading;

  return (
    <AuthShell>
      <div className="mb-8">
        <Logo size={44} className="mb-6 lg:hidden" />
        <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-white sm:text-4xl">
          {isLogin ? 'Welcome back' : 'Create your space'}
        </h1>
        <p className="mt-2 text-gray-500 dark:text-gray-400">
          {isLogin ? 'Your journey to peace continues here.' : 'Start your mental wellness journey in a minute.'}
        </p>
      </div>

      {/* Mode switch */}
      <div className="mb-6 grid grid-cols-2 rounded-2xl bg-slate-100 p-1 dark:bg-white/5" role="tablist">
        {[
          { label: 'Log in', value: true },
          { label: 'Sign up', value: false },
        ].map((tab) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            aria-selected={isLogin === tab.value}
            onClick={() => setIsLogin(tab.value)}
            className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
              isLogin === tab.value
                ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-medium text-red-600 animate-fade-in dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-medium text-emerald-700 animate-fade-in dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle size={18} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {showVerificationMessage && (
        <div className="mb-5 rounded-2xl border border-sky-100 bg-sky-50 p-5 text-sky-800 animate-fade-in dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-200">
          <div className="mb-2 flex items-center gap-2">
            <Mail size={18} className="text-sky-500" />
            <h3 className="font-semibold">Check your email</h3>
          </div>
          <p className="mb-3 text-sm leading-relaxed">
            We've sent a verification link to <strong>{email}</strong>. Open it to verify your account and finish signing up.
          </p>
          <p className="text-xs text-sky-700/80 dark:text-sky-300/80">Can't see it? Check your spam folder. The link expires in 24 hours.</p>
          <button
            onClick={async () => {
              const result = await resendVerification(email);
              if (result.success) {
                setSuccess(result.message!);
              } else {
                setError(result.message!);
              }
            }}
            className="mt-3 text-sm font-semibold text-sky-700 underline underline-offset-2 hover:text-sky-900 dark:text-sky-300"
          >
            Resend verification email
          </button>
        </div>
      )}

      <form onSubmit={handleAuth} className="space-y-4">
        {!isLogin && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 ml-1 block text-sm font-semibold text-gray-700 dark:text-gray-300">Full name</label>
              <div className="group relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-teal-500" size={18} />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="input pl-11"
                  autoComplete="name"
                  maxLength={60}
                  required
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 ml-1 flex items-center justify-between">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Username</label>
                {username && !isCheckingUser && usernameAvailable !== null && (
                  <span className={`text-xs font-semibold ${usernameAvailable ? 'text-teal-600' : 'text-red-500'}`}>
                    {usernameAvailable ? 'Looks good' : 'Taken'}
                  </span>
                )}
              </div>
              <div className="group relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-gray-400 transition-colors group-focus-within:text-teal-500">@</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                  maxLength={20}
                  title="3 to 20 lowercase letters, numbers, dots or underscores"
                  placeholder="username"
                  className={`input pl-10 pr-10 ${username && usernameAvailable === false ? 'border-red-300 focus:border-red-400 focus:ring-red-500/10' : ''}`}
                  autoComplete="username"
                  required
                  minLength={3}
                />
                {username && usernameAvailable !== null && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    {isCheckingUser ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                    ) : usernameAvailable ? (
                      <Check size={18} className="text-teal-500" />
                    ) : (
                      <X size={18} className="text-red-500" />
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 ml-1 block text-sm font-semibold text-gray-700 dark:text-gray-300">Email address</label>
          <div className="group relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-teal-500" size={18} />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input pl-11"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 ml-1 flex items-center justify-between">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Password</label>
            {isLogin && (
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={isLoading}
                className="text-sm font-semibold text-teal-600 hover:underline disabled:opacity-50 dark:text-teal-400"
              >
                Forgot password?
              </button>
            )}
          </div>
          <div className="group relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-teal-500" size={18} />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input pl-11 pr-12"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              minLength={isLogin ? undefined : 6}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={submitDisabled} className="btn-primary mt-2 w-full py-4 text-base">
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              {isLogin ? 'Logging in…' : 'Creating account…'}
            </>
          ) : (
            <>
              {isLogin ? 'Log in' : 'Create account'}
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
        {isLogin ? "New to Counsy? " : 'Already have an account? '}
        <button type="button" onClick={() => setIsLogin(!isLogin)} className="font-semibold text-teal-600 hover:underline dark:text-teal-400">
          {isLogin ? 'Create an account' : 'Log in instead'}
        </button>
      </p>
    </AuthShell>
  );
};

export default Auth;
