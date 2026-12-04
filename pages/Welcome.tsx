import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Sparkles, Timer, BarChart2, ShieldCheck, Smile, Heart } from 'lucide-react';
import { Logo } from '../components/Logo';
import { getUser } from '../services/storage';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: Sparkles, title: 'AI counselor', text: 'A warm, judgement-free listener for stressful days and late nights.', tint: 'from-teal-400 to-emerald-500' },
  { icon: BookOpen, title: 'Private journal', text: 'Reflect freely, get gentle insights, and lock what matters most.', tint: 'from-sky-400 to-indigo-500' },
  { icon: Timer, title: 'Focus sessions', text: 'Pomodoro-style timers to study with less burnout.', tint: 'from-amber-400 to-orange-500' },
  { icon: BarChart2, title: 'Mood insights', text: 'See patterns in how you feel across the week.', tint: 'from-fuchsia-400 to-rose-500' },
];

const Welcome: React.FC = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && (user || getUser())) {
      navigate('/home');
    }
  }, [user, loading, navigate]);

  return (
    <div className="app-bg relative min-h-screen overflow-hidden">
      {/* Decorative blobs */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-[30rem] w-[30rem] rounded-full bg-teal-200/50 blur-3xl animate-blob dark:bg-teal-500/10" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-[26rem] w-[26rem] rounded-full bg-indigo-200/40 blur-3xl animate-blob [animation-delay:-8s] dark:bg-indigo-500/10" />

      {/* Top bar */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5 sm:px-10">
        <Logo size={36} showText />
        <button onClick={() => navigate('/auth')} className="btn-ghost text-sm font-semibold">
          Log in
        </button>
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-6 sm:px-10 lg:grid-cols-2 lg:gap-16 lg:pt-16">
        {/* Hero copy */}
        <section className="text-center lg:text-left animate-fade-in">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-200/70 bg-white/70 px-3 py-1.5 text-xs font-semibold text-teal-700 backdrop-blur dark:border-teal-500/20 dark:bg-white/5 dark:text-teal-300">
            <Heart size={14} className="fill-current" /> Made for students
          </span>
          <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] text-gray-900 dark:text-white sm:text-5xl lg:text-6xl">
            For the nights you feel <span className="text-gradient">overwhelmed</span>, we're here.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-gray-500 dark:text-gray-400 lg:mx-0">
            Counsy is a calm, private companion to check in with your mood, journal your thoughts, focus better and talk things through.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <button onClick={() => navigate('/auth')} className="btn-primary px-8 py-4 text-base">
              Get started, it's free <ArrowRight size={18} />
            </button>
            <button onClick={() => navigate('/about')} className="btn-secondary px-8 py-4 text-base">
              Learn more
            </button>
          </div>
          <p className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-400 lg:justify-start">
            <ShieldCheck size={16} /> Private by design. Your journal is yours alone.
          </p>
        </section>

        {/* Hero visual */}
        <section className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden="true">
          <div className="absolute inset-6 rounded-[2.5rem] bg-gradient-to-br from-teal-400/30 to-indigo-400/20 blur-2xl" />
          <div className="relative space-y-4">
            <div className="card p-6 animate-float">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-500/10 dark:to-emerald-500/10">
                  <Logo size={40} />
                </div>
                <div>
                  <p className="eyebrow">Daily check-in</p>
                  <p className="font-display text-lg font-bold text-gray-900 dark:text-white">How are you feeling today?</p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-5 gap-2 text-2xl">
                {['😊', '😌', '😐', '😔', '😫'].map((e, i) => (
                  <span
                    key={e}
                    className={`flex aspect-square items-center justify-center rounded-2xl ${i === 1 ? 'bg-teal-500/15 ring-2 ring-teal-400' : 'bg-slate-100 dark:bg-white/5'}`}
                  >
                    {e}
                  </span>
                ))}
              </div>
            </div>

            <div className="ml-auto w-[88%] card p-5 animate-float [animation-delay:-2s]">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 text-white">
                  <Sparkles size={18} />
                </span>
                <p className="rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3 text-sm leading-relaxed text-gray-700 dark:bg-white/5 dark:text-gray-200">
                  Exams can feel like a lot. Want to try a 2-minute breathing break together before you dive back in?
                </p>
              </div>
            </div>

            <div className="w-[80%] card flex items-center gap-4 p-5 animate-float [animation-delay:-4s]">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                <Smile size={22} />
              </span>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">7-day streak</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                  <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Features */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-20 sm:px-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text, tint }) => (
            <div key={title} className="card card-hover p-6">
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tint} text-white shadow-lg`}>
                <Icon size={22} />
              </span>
              <h3 className="mt-5 text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-500 dark:text-gray-400">{text}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 text-center text-xs text-gray-400">
          Counsy is not a replacement for professional care. In India, call Tele-MANAS on 14416 (free, 24/7) or 112 in an emergency.
        </p>
      </section>
    </div>
  );
};

export default Welcome;
