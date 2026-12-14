import React, { useState } from 'react';
import Layout from '../components/Layout';
import { CrisisSheet } from '../components/CrisisSupport';
import { User, Shield, Sun, Moon, ChevronRight, LifeBuoy, Info, LogOut, Mail, Flame, Timer, Pencil, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getUser, logoutUser } from '../services/storage'; // Fallback
import { signOut, deleteAccount } from '../services/auth';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

type MenuItemProps = {
  icon: any;
  label: string;
  detail?: string;
  tint?: string;
  right?: React.ReactNode;
  onClick?: () => void;
};

const MenuItem: React.FC<MenuItemProps> = ({ icon: Icon, label, detail, tint = 'bg-teal-500/10 text-teal-600 dark:text-teal-300', right, onClick }) => (
  <button
    onClick={onClick}
    className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]"
  >
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}>
      <Icon size={19} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-semibold text-gray-800 dark:text-gray-100">{label}</span>
      {detail && <span className="block truncate text-xs text-gray-400">{detail}</span>}
    </span>
    {right ?? <ChevronRight className="shrink-0 text-gray-300 dark:text-gray-600" size={18} />}
  </button>
);

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { user: supabaseUser } = useAuth();
  const user = supabaseUser || getUser(); // Use Supabase user or fallback to localStorage
  const { isDark, toggleTheme } = useTheme();
  const [showHelp, setShowHelp] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    const result = await deleteAccount();
    setDeleting(false);
    if (!result.success) {
      setDeleteError(result.message || 'Could not delete your account.');
      return;
    }
    logoutUser();
    alert(result.message);
    navigate('/', { replace: true });
  };

  const handleLogout = async () => {
    try {
      if (supabaseUser) {
        await signOut();
      } else {
        logoutUser();
      }
      navigate('/auth');
    } catch (error) {
      console.error('Logout error:', error);
      logoutUser();
      navigate('/auth');
    }
  };

  if (!user) return null;

  const joined = user.joinedDate
    ? new Date(user.joinedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : null;

  return (
    <Layout withNav width="default" className="px-5 pt-8 pb-10 sm:px-8 lg:px-10 lg:pt-12">
      <h1 className="page-title mb-6">Profile & settings</h1>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start">
        {/* Identity card */}
        <section className="card overflow-hidden lg:sticky lg:top-8">
          <div className="relative h-24 bg-gradient-to-r from-teal-400 via-emerald-400 to-sky-400">
            <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:18px_18px]" />
          </div>
          <div className="flex flex-col items-center px-6 pb-6 text-center">
            <img
              src={user.avatarUrl}
              alt="Profile"
              className="relative z-10 -mt-12 h-24 w-24 rounded-full border-4 border-white bg-white object-cover shadow-lift dark:border-gray-900"
            />
            <h2 className="mt-3 font-display text-2xl font-bold text-gray-900 dark:text-white">{user.name}</h2>
            <p className="text-sm font-medium text-teal-600 dark:text-teal-400">@{user.username}</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Building a better mind{joined ? ` · since ${joined}` : ''}
            </p>
            <button onClick={() => navigate('/edit-profile')} className="btn-secondary mt-5 w-full py-3">
              <Pencil size={16} /> Edit profile
            </button>
            <div className="mt-3 grid w-full grid-cols-2 gap-3">
              <button onClick={() => navigate('/streaks')} className="btn-ghost justify-center rounded-2xl bg-slate-50 py-3 text-sm dark:bg-white/[0.03]">
                <Flame size={16} className="text-orange-500" /> Streaks
              </button>
              <button onClick={() => navigate('/focus')} className="btn-ghost justify-center rounded-2xl bg-slate-50 py-3 text-sm dark:bg-white/[0.03]">
                <Timer size={16} className="text-amber-500" /> Focus
              </button>
            </div>
          </div>
        </section>

        {/* Settings */}
        <div className="space-y-6">
          <section>
            <h3 className="eyebrow mb-3 ml-1">Account</h3>
            <div className="card divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
              <MenuItem icon={User} label="Edit profile" detail="Name and avatar" onClick={() => navigate('/edit-profile')} />
              <MenuItem
                icon={isDark ? Moon : Sun}
                label="Dark mode"
                detail={isDark ? 'On' : 'Off'}
                tint="bg-indigo-500/10 text-indigo-600 dark:text-indigo-300"
                onClick={toggleTheme}
                right={
                  <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${isDark ? 'bg-teal-500' : 'bg-slate-200'}`}>
                    <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${isDark ? 'left-6' : 'left-1'}`} />
                  </span>
                }
              />
            </div>
          </section>

          <section>
            <h3 className="eyebrow mb-3 ml-1">Support</h3>
            <div className="card divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
              <MenuItem
                icon={LifeBuoy}
                label="Crisis helplines"
                detail="Talk to someone now, free and 24/7"
                tint="bg-rose-500/10 text-rose-500 dark:text-rose-300"
                onClick={() => setShowHelp(true)}
              />
              <MenuItem
                icon={Mail}
                label="Help center"
                detail="kaushikmendhe360@gmail.com"
                tint="bg-sky-500/10 text-sky-600 dark:text-sky-300"
                onClick={() => window.open('mailto:kaushikmendhe360@gmail.com')}
              />
              <MenuItem icon={Info} label="About Counsy" tint="bg-slate-500/10 text-slate-600 dark:text-slate-300" onClick={() => navigate('/about')} />
            </div>
          </section>

          <section>
            <h3 className="eyebrow mb-3 ml-1">Data</h3>
            <div className="card divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
              <MenuItem
                icon={Shield}
                label="Clear local data"
                detail="Remove old data saved in this browser"
                tint="bg-amber-500/10 text-amber-600 dark:text-amber-300"
                onClick={() => {
                  if (confirm('Clear all local data? This will remove old chat history, journals, etc. saved in this browser.')) {
                    localStorage.clear();
                    alert('Local data cleared! Please refresh the page.');
                  }
                }}
              />
              {supabaseUser && (
                <MenuItem
                  icon={Trash2}
                  label="Delete my account"
                  detail="Permanently erase your journal, moods, chats and login"
                  tint="bg-red-500/10 text-red-600 dark:text-red-300"
                  onClick={() => { setShowDelete(true); setDeleteConfirm(''); setDeleteError(null); }}
                />
              )}
            </div>
          </section>

          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 py-4 font-semibold text-red-600 transition-colors hover:bg-red-100 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/15"
          >
            <LogOut size={20} /> Log out
          </button>
        </div>
      </div>

      <CrisisSheet open={showHelp} onClose={() => setShowHelp(false)} />

      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <div className="card w-full max-w-md p-6 animate-scale-in">
            <h2 id="delete-title" className="font-display text-xl font-bold text-gray-900 dark:text-white">Delete your account?</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
              This permanently deletes your login, journal entries, mood check-ins, chats and streaks. It can't be undone.
            </p>
            <label className="mt-4 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Type <span className="font-mono text-red-600 dark:text-red-300">DELETE</span> to confirm
            </label>
            <input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              className="input mt-1.5"
              autoComplete="off"
              autoFocus
            />
            {deleteError && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300">{deleteError}</p>}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button onClick={() => setShowDelete(false)} className="btn-secondary py-3" disabled={deleting}>Cancel</button>
              <button
                onClick={handleDelete}
                disabled={deleteConfirm.trim() !== 'DELETE' || deleting}
                className="flex items-center justify-center gap-2 rounded-2xl bg-red-600 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Delete forever'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Profile;
