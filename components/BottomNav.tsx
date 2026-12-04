import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, BookOpen, Sparkles, BarChart2, User, Flame, Timer, LifeBuoy, Moon, Sun } from 'lucide-react';
import { Logo } from './Logo';
import { CrisisSheet } from './CrisisSupport';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getUser } from '../services/storage';

const PRIMARY = [
  { path: '/home', icon: Home, label: 'Home' },
  { path: '/journal', icon: BookOpen, label: 'Journal' },
  { path: '/counselor', icon: Sparkles, label: 'Counselor' },
  { path: '/insights', icon: BarChart2, label: 'Insights' },
  { path: '/profile', icon: User, label: 'Profile' },
];

const SECONDARY = [
  { path: '/streaks', icon: Flame, label: 'Streaks' },
  { path: '/focus', icon: Timer, label: 'Focus timer' },
];

/**
 * App navigation. Desktop (lg+): a fixed left sidebar. Mobile: a floating bottom bar.
 * Rendered by <Layout withNav />.
 */
const AppNav: React.FC<{ showMobileBar?: boolean }> = ({ showMobileBar = true }) => {
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const user = authUser || getUser(); // same legacy localStorage fallback the pages use
  const { isDark, toggleTheme } = useTheme();
  const [helpOpen, setHelpOpen] = useState(false);

  const sideLink = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
      isActive
        ? 'bg-teal-500/10 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300'
        : 'text-gray-500 hover:bg-slate-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-white'
    }`;

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-slate-200/70 bg-white/80 px-5 py-6 backdrop-blur-xl dark:border-white/[0.06] dark:bg-gray-950/70 lg:flex">
        <button onClick={() => navigate('/home')} className="mb-8 flex items-center px-2" aria-label="Counsy home">
          <Logo size={36} showText />
        </button>

        <p className="eyebrow mb-2 px-4">Menu</p>
        <nav className="space-y-1">
          {PRIMARY.map(({ path, icon: Icon, label }) => (
            <NavLink key={path} to={path} className={sideLink}>
              {({ isActive }) => (
                <>
                  <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                  <span>{label}</span>
                  {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-teal-500" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <p className="eyebrow mb-2 mt-6 px-4">Tools</p>
        <nav className="space-y-1">
          {SECONDARY.map(({ path, icon: Icon, label }) => (
            <NavLink key={path} to={path} className={sideLink}>
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-3">
          <button
            onClick={() => setHelpOpen(true)}
            className="flex w-full items-center gap-3 rounded-2xl bg-gradient-to-br from-rose-50 to-orange-50 p-4 text-left ring-1 ring-rose-100 transition hover:ring-rose-200 dark:from-rose-500/10 dark:to-orange-500/5 dark:ring-rose-500/20"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-rose-500 shadow-sm dark:bg-rose-500/20 dark:text-rose-300">
              <LifeBuoy size={20} />
            </span>
            <span>
              <span className="block text-sm font-semibold text-gray-900 dark:text-white">Need to talk?</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400">Free helplines, 24/7</span>
            </span>
          </button>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 p-3 dark:border-white/[0.06]">
            <button onClick={() => navigate('/profile')} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <img
                src={user?.avatarUrl || 'https://api.dicebear.com/7.x/avataaars/svg?seed=counsy'}
                alt=""
                className="h-10 w-10 shrink-0 rounded-full bg-teal-50 ring-2 ring-white dark:bg-gray-800 dark:ring-gray-900"
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{user?.name || 'Welcome'}</span>
                <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{user ? 'View profile' : 'Not signed in'}</span>
              </span>
            </button>
            <button onClick={toggleTheme} className="icon-btn h-9 w-9 shrink-0" aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile bottom bar */}
      {showMobileBar && (
        <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-safe lg:hidden">
          <div className="glass mx-auto mb-3 flex max-w-md items-center justify-around rounded-3xl px-2 py-2 shadow-lift">
            {PRIMARY.map(({ path, icon: Icon, label }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `flex w-16 flex-col items-center gap-1 rounded-2xl py-1.5 text-[10px] font-semibold transition-colors ${
                    isActive ? 'text-teal-600 dark:text-teal-300' : 'text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`flex h-8 w-12 items-center justify-center rounded-full transition-all ${isActive ? 'bg-teal-500/10 dark:bg-teal-400/15' : ''}`}>
                      <Icon size={21} strokeWidth={isActive ? 2.4 : 2} />
                    </span>
                    {label}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}

      <CrisisSheet open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
};

export default AppNav;
