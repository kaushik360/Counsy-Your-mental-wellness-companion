import React, { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { getUser, saveMood, getMoods } from '../services/storage'; // Old storage for fallback
import { getMoods as getSupabaseMoods, saveMood as saveSupabaseMood } from '../services/database';
import { getMoodInsight } from '../services/ai';
import { User, MoodEntry } from '../types';
import { PenTool, Brain, Zap, Target, Laugh, Smile, Meh, Frown, Moon, CheckCircle, LifeBuoy, ChevronRight, Sparkles, ArrowRight } from 'lucide-react';
import { CrisisSheet } from '../components/CrisisSupport';
import { useNavigate } from 'react-router-dom';
import { localDateKey, localDateKeyDaysAgo } from '../utils/date';

const MOODS = [
  { label: 'Ecstatic', icon: Laugh, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-500/10' },
  { label: 'Happy', icon: Smile, color: 'text-teal-500', bg: 'bg-teal-50 dark:bg-teal-500/10' },
  { label: 'Neutral', icon: Meh, color: 'text-slate-400', bg: 'bg-slate-100 dark:bg-white/5' },
  { label: 'Sad', icon: Frown, color: 'text-sky-500', bg: 'bg-sky-50 dark:bg-sky-500/10' },
  { label: 'Anxious', icon: Zap, color: 'text-violet-500', bg: 'bg-violet-50 dark:bg-violet-500/10' },
  { label: 'Focused', icon: Brain, color: 'text-indigo-500', bg: 'bg-indigo-50 dark:bg-indigo-500/10' },
  { label: 'Sleepy', icon: Moon, color: 'text-indigo-300', bg: 'bg-indigo-50/60 dark:bg-indigo-400/10' },
];

const QUICK_ACTIONS = [
  { path: '/journal', icon: PenTool, title: 'Journal', text: 'Write down your thoughts', tint: 'from-sky-400 to-indigo-500' },
  { path: '/focus', icon: Target, title: 'Focus mode', text: 'Study without distractions', tint: 'from-amber-400 to-orange-500' },
  { path: '/counselor', icon: Sparkles, title: 'Counsy AI', text: 'Talk it through, any time', tint: 'from-teal-400 to-emerald-500' },
  { path: '/streaks', icon: Zap, title: 'Streaks', text: 'Track your progress', tint: 'from-fuchsia-400 to-rose-500' },
];

const greeting = () => {
  const h = new Date().getHours();
  if (h < 5) return 'Hello';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

const Home: React.FC = () => {
  const { user: supabaseUser, loading } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [submittedInsight, setSubmittedInsight] = useState<string | null>(null);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [showHelp, setShowHelp] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Wait for the Supabase session check before deciding the user is signed out
    if (loading) return;

    const currentUser = supabaseUser || getUser(); // Fallback to localStorage
    if (!currentUser) {
      navigate('/auth');
      return;
    }

    setUser(currentUser);
    loadMoods(currentUser);
  }, [supabaseUser, loading, navigate]);

  const loadMoods = async (currentUser: User) => {
    if (!currentUser) return;

    try {
      const userMoods: MoodEntry[] = supabaseUser ? await getSupabaseMoods(currentUser.id) : getMoods();
      setMoods(userMoods);

      // Check if already checked in today
      if (userMoods.length > 0) {
        const latest = userMoods[0];
        if (localDateKey() === localDateKey(latest.timestamp)) {
          setSelectedMood(latest.mood);
          setSubmittedInsight(latest.aiInsight || "You've already checked in today. Great job keeping track!");
        }
      }
    } catch (error) {
      console.error('Error loading moods:', error);
    }
  };

  const handleMoodSelect = (moodLabel: string) => {
    // Only allow selection if not already submitted today
    if (!submittedInsight) {
      setSelectedMood(moodLabel);
    }
  };

  const submitMood = async () => {
    if (!selectedMood || !user) return;
    setIsSubmitting(true);
    setSaveError(null);

    try {
      const insight = await getMoodInsight(selectedMood);

      const entry: Omit<MoodEntry, 'id'> = {
        mood: selectedMood as any,
        timestamp: new Date().toISOString(),
        aiInsight: insight,
      };

      if (supabaseUser) {
        await saveSupabaseMood(user.id, entry);
      } else {
        saveMood({ id: Date.now().toString(), ...entry });
      }

      setSubmittedInsight(insight);
      await loadMoods(user);
    } catch (error) {
      console.error('Error saving mood:', error);
      setSaveError("We couldn't save your check-in. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Last 7 days of check-ins (latest entry per day)
  const week = useMemo(() => {
    const byDay = new Map<string, string>();
    for (const m of moods) {
      const key = localDateKey(m.timestamp);
      if (!byDay.has(key)) byDay.set(key, m.mood);
    }
    return Array.from({ length: 7 }, (_, i) => {
      const daysAgo = 6 - i;
      const key = localDateKeyDaysAgo(daysAgo);
      const d = new Date();
      d.setDate(d.getDate() - daysAgo);
      return {
        key,
        label: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2),
        mood: MOODS.find((x) => x.label === byDay.get(key)),
        isToday: daysAgo === 0,
      };
    });
  }, [moods]);
  const daysLogged = week.filter((d) => d.mood).length;

  if (loading || !user) {
    return (
      <Layout withNav>
        <div className="flex h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
        </div>
      </Layout>
    );
  }

  const firstName = user.name?.split(' ')[0] || user.name;

  return (
    <Layout withNav width="wide" className="px-5 pt-8 sm:px-8 lg:px-10 lg:pt-12">
      {/* Header */}
      <header className="mb-8 flex items-center justify-between gap-4 animate-fade-in">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-gray-900 dark:text-white lg:text-4xl">
            {greeting()}, <span className="text-gradient">{firstName}</span>
          </h1>
        </div>
        <button onClick={() => navigate('/profile')} className="shrink-0 lg:hidden" aria-label="Profile">
          <img src={user.avatarUrl} alt="" className="h-12 w-12 rounded-full bg-teal-50 ring-4 ring-white shadow-card dark:bg-gray-800 dark:ring-gray-900" />
        </button>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Mood Check-in Card */}
        <section className="card relative overflow-hidden p-6 sm:p-8 lg:col-span-2 animate-fade-in">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-teal-200/40 blur-3xl dark:bg-teal-500/10" />
          {!submittedInsight ? (
            <div className="relative">
              <p className="eyebrow">Daily check-in</p>
              <h2 className="mt-1 text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">How are you feeling today?</h2>
              <div className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-7 sm:gap-3">
                {MOODS.map((mood) => {
                  const Icon = mood.icon;
                  const isSelected = selectedMood === mood.label;
                  return (
                    <button
                      key={mood.label}
                      onClick={() => handleMoodSelect(mood.label)}
                      aria-pressed={isSelected}
                      className={`group flex flex-col items-center justify-center rounded-2xl px-1 py-3 transition-all ${
                        isSelected
                          ? 'bg-teal-500/10 ring-2 ring-teal-500 scale-[1.04] dark:bg-teal-400/10'
                          : 'hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <span className={`mb-2 flex h-12 w-12 items-center justify-center rounded-2xl transition-transform group-hover:scale-110 ${mood.bg}`}>
                        <Icon size={26} className={mood.color} strokeWidth={1.8} />
                      </span>
                      <span className={`text-xs font-semibold ${isSelected ? 'text-teal-700 dark:text-teal-300' : 'text-gray-500 dark:text-gray-400'}`}>
                        {mood.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-6 dark:border-white/[0.06] sm:flex-row sm:items-center sm:justify-between">
                <p className={`text-sm ${saveError ? 'text-red-600 dark:text-red-300' : 'text-gray-500 dark:text-gray-400'}`} role={saveError ? 'alert' : undefined}>
                  {saveError || (selectedMood ? `Feeling ${selectedMood.toLowerCase()}. Ready when you are.` : 'Pick the one that fits best right now.')}
                </p>
                <button disabled={!selectedMood || isSubmitting} onClick={submitMood} className="btn-primary sm:w-auto">
                  {isSubmitting ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Saving…
                    </>
                  ) : (
                    'Log check-in'
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="relative flex flex-col items-center text-center animate-fade-in sm:flex-row sm:items-start sm:text-left sm:gap-6">
              <div className="mb-4 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 text-white shadow-glow sm:mb-0">
                <CheckCircle size={30} />
              </div>
              <div className="flex-1">
                <p className="eyebrow">Today · {selectedMood}</p>
                <h2 className="mt-1 text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">Check-in complete</h2>
                <blockquote className="mt-4 rounded-2xl border border-teal-100 bg-teal-50/80 p-4 text-sm font-medium leading-relaxed text-teal-900 dark:border-teal-500/20 dark:bg-teal-500/10 dark:text-teal-100">
                  "{submittedInsight}"
                </blockquote>
                <button onClick={() => navigate('/journal')} className="btn-primary mt-5 w-full sm:w-auto">
                  Continue to journal <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Side column */}
        <div className="flex flex-col gap-6">
          <section className="card p-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <div>
                <p className="eyebrow">This week</p>
                <p className="mt-1 font-display text-lg font-bold text-gray-900 dark:text-white">
                  {daysLogged} of 7 days logged
                </p>
              </div>
              <button onClick={() => navigate('/insights')} className="btn-ghost px-2 text-sm text-teal-600 dark:text-teal-400">
                Insights <ChevronRight size={16} />
              </button>
            </div>
            <div className="mt-5 grid grid-cols-7 gap-1.5">
              {week.map((d) => {
                const Icon = d.mood?.icon;
                return (
                  <div key={d.key} className="flex flex-col items-center gap-2">
                    <span
                      title={d.mood?.label || 'No check-in'}
                      className={`flex aspect-square w-full items-center justify-center rounded-xl ${
                        d.mood ? d.mood.bg : 'border border-dashed border-slate-200 dark:border-white/10'
                      } ${d.isToday ? 'ring-2 ring-teal-400/60' : ''}`}
                    >
                      {Icon && <Icon size={18} className={d.mood!.color} />}
                    </span>
                    <span className={`text-[11px] font-semibold ${d.isToday ? 'text-teal-600 dark:text-teal-400' : 'text-gray-400'}`}>{d.label}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Urgent help */}
          <button
            onClick={() => setShowHelp(true)}
            className="group flex w-full items-center gap-4 rounded-3xl bg-gradient-to-br from-rose-50 to-orange-50 p-5 text-left ring-1 ring-rose-100 transition-all hover:-translate-y-0.5 hover:ring-rose-200 dark:from-rose-500/10 dark:to-orange-500/5 dark:ring-rose-500/20"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-rose-500 shadow-sm dark:bg-rose-500/20 dark:text-rose-300">
              <LifeBuoy size={22} />
            </span>
            <span className="flex-1">
              <span className="block font-semibold text-gray-900 dark:text-white">Need to talk to someone now?</span>
              <span className="block text-sm text-gray-500 dark:text-gray-400">Free, confidential helplines, 24/7</span>
            </span>
            <ChevronRight size={18} className="text-rose-300 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <section className="mt-10 pb-10">
        <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-white">Quick actions</h3>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {QUICK_ACTIONS.map(({ path, icon: Icon, title, text, tint }) => (
            <button key={path} onClick={() => navigate(path)} className="card card-hover flex flex-col items-start p-5 text-left">
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tint} text-white shadow-lg`}>
                <Icon size={22} />
              </span>
              <span className="mt-4 font-bold text-gray-900 dark:text-white">{title}</span>
              <span className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 sm:text-sm">{text}</span>
            </button>
          ))}
        </div>
      </section>

      <CrisisSheet open={showHelp} onClose={() => setShowHelp(false)} />
    </Layout>
  );
};

export default Home;
