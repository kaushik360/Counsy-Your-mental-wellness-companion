import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { BarChart2, Award, CalendarCheck, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { getMoods as getLocalMoods } from '../services/storage';
import { getMoods as getSupabaseMoods } from '../services/database';
import { useAuth } from '../context/AuthContext';
import { MoodEntry } from '../types';
import { localDateKey } from '../utils/date';

// Mood mapping to numeric values for graph
const MOOD_SCORES: Record<string, number> = {
  Ecstatic: 6,
  Happy: 5,
  Focused: 4,
  Neutral: 3,
  Sleepy: 2,
  Sad: 1,
  Anxious: 0,
};

const MOOD_COLORS: Record<string, string> = {
  Ecstatic: 'bg-amber-400',
  Happy: 'bg-teal-400',
  Focused: 'bg-indigo-400',
  Neutral: 'bg-slate-300 dark:bg-slate-500',
  Sleepy: 'bg-indigo-300',
  Sad: 'bg-sky-400',
  Anxious: 'bg-violet-400',
};

const getMoodName = (score: number) => Object.keys(MOOD_SCORES).find((key) => MOOD_SCORES[key] === score) || '';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length && payload[0].value !== null) {
    return (
      <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-xl outline-none dark:border-gray-700 dark:bg-gray-800">
        <p className="mb-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{label}</p>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-teal-500" />
          <p className="text-sm font-bold text-gray-900 dark:text-white">{getMoodName(payload[0].value)}</p>
        </div>
      </div>
    );
  }
  return null;
};

const Insights: React.FC = () => {
  const [chartData, setChartData] = useState<any[]>([]);
  const [topMood, setTopMood] = useState<string>('N/A');
  const [totalCheckins, setTotalCheckins] = useState<number>(0);
  const [distribution, setDistribution] = useState<[string, number][]>([]);
  const { user: supabaseUser } = useAuth();

  useEffect(() => {
    let cancelled = false;
    // Supabase users' moods live in the database; localStorage is only the legacy offline mode.
    const load = async () => {
      const moods = supabaseUser ? await getSupabaseMoods(supabaseUser.id) : getLocalMoods();
      if (!cancelled) buildStats(moods);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [supabaseUser]);

  const buildStats = (moods: MoodEntry[]) => {
    setTotalCheckins(moods.length);

    const moodCounts: Record<string, number> = {};
    moods.forEach((m) => {
      moodCounts[m.mood] = (moodCounts[m.mood] || 0) + 1;
    });
    const sorted = Object.entries(moodCounts).sort((a, b) => b[1] - a[1]);
    setDistribution(sorted);
    if (sorted.length > 0) setTopMood(sorted[0][0]);

    // Last 7 days
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateString = localDateKey(d);
      // Moods are sorted newest first, so this is the latest entry for that local day
      const entry = moods.find((m) => localDateKey(m.timestamp) === dateString);
      last7Days.push({ name: days[d.getDay()], mood: entry ? MOOD_SCORES[entry.mood] : null });
    }
    setChartData(last7Days);
  };

  const daysThisWeek = chartData.filter((d) => d.mood !== null).length;
  const noWeekData = chartData.every((d) => d.mood === null);

  const STATS = [
    { label: 'Top mood', value: topMood, icon: Award, tint: 'from-teal-400 to-emerald-500' },
    { label: 'Total check-ins', value: totalCheckins, icon: Activity, tint: 'from-indigo-400 to-violet-500' },
    { label: 'Days this week', value: `${daysThisWeek}/7`, icon: CalendarCheck, tint: 'from-amber-400 to-orange-500' },
  ];

  return (
    <Layout withNav width="wide" className="px-5 pt-8 pb-10 sm:px-8 lg:px-10 lg:pt-12">
      <header className="mb-8 flex items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-400 to-rose-500 text-white shadow-lg">
          <BarChart2 size={22} />
        </span>
        <div>
          <h1 className="page-title">Insights</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Patterns in how you've been feeling.</p>
        </div>
      </header>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {STATS.map(({ label, value, icon: Icon, tint }) => (
          <div key={label} className="card flex items-center gap-4 p-5 animate-fade-in">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tint} text-white shadow-md`}>
              <Icon size={22} />
            </span>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
              <p className="font-display text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-gray-900 dark:text-white">Mood over the last 7 days</h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-gray-500 dark:bg-white/5 dark:text-gray-400">This week</span>
          </div>
          <div className="h-64 w-full lg:h-72">
            {noWeekData ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-sm text-gray-400 dark:text-gray-500">
                <BarChart2 size={28} className="mb-2 opacity-50" />
                No check-ins this week yet. Log your mood on Home to see your chart.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#14b8a6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis hide domain={[0, 6]} />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#14b8a6', strokeWidth: 1, strokeDasharray: '4 4' }} />
                  <Area
                    type="monotone"
                    dataKey="mood"
                    stroke="#14b8a6"
                    strokeWidth={3}
                    fill="url(#moodFill)"
                    connectNulls
                    dot={{ fill: '#14b8a6', strokeWidth: 2, r: 4, stroke: '#fff' }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="mb-5 font-bold text-gray-900 dark:text-white">Mood mix</h2>
          {distribution.length === 0 ? (
            <p className="text-sm text-gray-400">Your mood breakdown will appear after your first check-in.</p>
          ) : (
            <ul className="space-y-4">
              {distribution.map(([mood, count]) => {
                const pct = Math.round((count / Math.max(totalCheckins, 1)) * 100);
                return (
                  <li key={mood}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="font-medium text-gray-700 dark:text-gray-200">{mood}</span>
                      <span className="text-gray-400">
                        {count} · {pct}%
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
                      <div className={`h-full rounded-full ${MOOD_COLORS[mood] || 'bg-teal-400'}`} style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </Layout>
  );
};

export default Insights;
