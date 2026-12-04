import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { Flame, BookOpen, Smile, Zap, Trophy, Calendar, Target } from 'lucide-react';
import { getStreakData } from '../services/storage'; // Fallback
import { getStreakData as getSupabaseStreakData } from '../services/database';
import { getUser } from '../services/storage';
import { AchievementType, StreakData, User } from '../types';
import { useAuth } from '../context/AuthContext';

const ACHIEVEMENTS = [
  { type: AchievementType.CALM_STARTER, icon: Zap, hint: 'Complete your first activity' },
  { type: AchievementType.MINDFUL_7_DAY, icon: Calendar, hint: 'Reach a 7-day streak' },
  { type: AchievementType.FOCUS_MASTER, icon: Target, hint: '5-day focus streak' },
  { type: AchievementType.CONSISTENCY_CHAMP, icon: Trophy, hint: 'Reach a 30-day streak' },
];

const Streaks: React.FC = () => {
  const { user: supabaseUser } = useAuth();
  const [data, setData] = useState<StreakData | null>(null);

  useEffect(() => {
    const currentUser = supabaseUser || getUser();
    if (currentUser) {
      loadStreakData(currentUser);
    }
  }, [supabaseUser]);

  const loadStreakData = async (currentUser: User) => {
    try {
      setData(supabaseUser ? await getSupabaseStreakData(currentUser.id) : getStreakData());
    } catch (error) {
      console.error('Error loading streak data:', error);
      setData(getStreakData());
    }
  };

  if (!data) {
    return (
      <Layout withNav>
        <div className="flex h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
        </div>
      </Layout>
    );
  }

  const METRICS = [
    { label: 'Journaling', value: data.journalStreak, icon: BookOpen, tint: 'from-sky-400 to-indigo-500' },
    { label: 'Mood check-ins', value: data.moodStreak, icon: Smile, tint: 'from-teal-400 to-emerald-500' },
    { label: 'Focus sessions', value: data.focusStreak, icon: Zap, tint: 'from-amber-400 to-orange-500' },
  ];

  // Progress ring toward the next milestone
  const milestone = data.currentStreak < 7 ? 7 : data.currentStreak < 30 ? 30 : Math.ceil((data.currentStreak + 1) / 30) * 30;
  const progress = Math.min(data.currentStreak / milestone, 1);
  const R = 88;
  const C = 2 * Math.PI * R;
  const unlocked = ACHIEVEMENTS.filter((a) => data.achievements.includes(a.type)).length;
  const daysToGo = milestone - data.currentStreak;

  return (
    <Layout withNav width="default" className="px-5 pt-8 pb-10 sm:px-8 lg:px-10 lg:pt-12">
      <header className="mb-8 flex items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 text-white shadow-lg">
          <Flame size={22} className="fill-current" />
        </span>
        <div>
          <h1 className="page-title">Your streaks</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Small steps, every day.</p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Main streak ring */}
        <section className="card relative flex flex-col items-center overflow-hidden p-8 lg:col-span-2">
          <div className="pointer-events-none absolute -top-24 h-64 w-64 rounded-full bg-orange-200/40 blur-3xl dark:bg-orange-500/10" />
          <div className="relative h-52 w-52">
            <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
              <defs>
                <linearGradient id="streakRing" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#14b8a6" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
              <circle cx="100" cy="100" r={R} fill="none" strokeWidth="14" className="stroke-slate-100 dark:stroke-white/5" />
              <circle
                cx="100"
                cy="100"
                r={R}
                fill="none"
                stroke="url(#streakRing)"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - progress)}
                className="transition-[stroke-dashoffset] duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <Flame size={26} className="mb-1 fill-orange-400 text-orange-400" />
              <span className="font-display text-5xl font-extrabold text-gray-900 dark:text-white">{data.currentStreak}</span>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">{data.currentStreak === 1 ? 'day' : 'days'}</span>
            </div>
          </div>
          <p className="relative mt-5 text-lg font-bold text-gray-900 dark:text-white">Current streak</p>
          <p className="relative mt-1 text-sm text-gray-500 dark:text-gray-400">
            {daysToGo} more {daysToGo === 1 ? 'day' : 'days'} to reach {milestone}
          </p>
        </section>

        {/* Metric streaks */}
        <section className="flex flex-col gap-4 lg:col-span-3">
          {METRICS.map(({ label, value, icon: Icon, tint }) => (
            <div key={label} className="card flex flex-1 items-center gap-4 p-5">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tint} text-white shadow-md`}>
                <Icon size={22} />
              </span>
              <div className="flex-1">
                <p className="font-semibold text-gray-900 dark:text-white">{label}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">streak</p>
              </div>
              <p className="font-display text-3xl font-bold text-gray-900 dark:text-white">
                {value}
                <span className="ml-1 text-sm font-medium text-gray-400">{value === 1 ? 'day' : 'days'}</span>
              </p>
            </div>
          ))}
        </section>
      </div>

      {/* Achievements */}
      <section className="mt-10">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Achievements</h2>
          <span className="text-sm text-gray-400">
            {unlocked} of {ACHIEVEMENTS.length} unlocked
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {ACHIEVEMENTS.map(({ type, icon: Icon, hint }) => {
            const earned = data.achievements.includes(type);
            return (
              <div key={type} className={`card flex flex-col items-center p-5 text-center ${earned ? '' : 'opacity-75'}`}>
                <span
                  className={`mb-3 flex h-16 w-16 items-center justify-center rounded-full ${
                    earned
                      ? 'bg-gradient-to-br from-amber-300 to-orange-500 text-white shadow-lg shadow-orange-500/30'
                      : 'border-2 border-dashed border-slate-200 text-gray-300 dark:border-white/10 dark:text-gray-600'
                  }`}
                >
                  <Icon size={26} />
                </span>
                <p className="text-sm font-bold text-gray-900 dark:text-white">{type}</p>
                <p className="mt-0.5 text-xs text-gray-400">{earned ? 'Unlocked' : hint}</p>
              </div>
            );
          })}
        </div>
      </section>
    </Layout>
  );
};

export default Streaks;
