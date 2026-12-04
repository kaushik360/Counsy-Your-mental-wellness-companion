import React, { useState, useEffect, useRef } from 'react';
import Layout from '../components/Layout';
import { ArrowLeft, Play, Pause, RotateCcw, CheckCircle, Coffee, Brain, Lightbulb } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { completeFocusSession as completeLocalFocusSession } from '../services/storage';
import { completeFocusSession } from '../services/database';
import { useAuth } from '../context/AuthContext';

const FOCUS_TIME = 25 * 60; // 25 minutes
const BREAK_TIME = 5 * 60; // 5 minutes

const TIPS = [
  'Put your phone in another room or face-down.',
  'Pick one small task before you press start.',
  'Keep water nearby and take the break, even if you feel on a roll.',
];

const Focus: React.FC = () => {
  const navigate = useNavigate();
  const { user: supabaseUser } = useAuth();
  const [timeLeft, setTimeLeft] = useState(FOCUS_TIME);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [showCompletion, setShowCompletion] = useState(false);
  const timerRef = useRef<number | null>(null);

  const totalTime = mode === 'focus' ? FOCUS_TIME : BREAK_TIME;
  const progress = ((totalTime - timeLeft) / totalTime) * 100;

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      handleComplete();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, timeLeft]);

  const handleComplete = () => {
    setIsActive(false);
    if (timerRef.current) clearInterval(timerRef.current);

    // Audio cue (simple beep)
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.type = 'sine';
      oscillator.frequency.value = mode === 'focus' ? 880 : 500;
      gainNode.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + 0.5);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (e) {
      // Audio might be blocked, ignore
    }

    if (mode === 'focus') {
      // Save to Supabase for signed-in users so the focus streak and achievements update
      if (supabaseUser) {
        completeFocusSession(supabaseUser.id).catch((e) => console.error('Error saving focus session:', e));
      } else {
        completeLocalFocusSession();
      }
      setShowCompletion(true);
    } else {
      // Break over, reset to focus
      setMode('focus');
      setTimeLeft(FOCUS_TIME);
    }
  };

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(mode === 'focus' ? FOCUS_TIME : BREAK_TIME);
    setShowCompletion(false);
  };

  const switchMode = (newMode: 'focus' | 'break') => {
    setIsActive(false);
    setMode(newMode);
    setTimeLeft(newMode === 'focus' ? FOCUS_TIME : BREAK_TIME);
    setShowCompletion(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Dimensions for SVG
  const size = 300;
  const strokeWidth = 12;
  const center = size / 2;
  const radius = center - strokeWidth * 1.5;
  const circumference = 2 * Math.PI * radius;
  const isFocus = mode === 'focus';

  return (
    <Layout withNav width="default" className="px-5 pt-6 pb-10 sm:px-8 lg:px-10 lg:pt-12">
      <header className="mb-6 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="icon-btn lg:hidden" aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="page-title">Focus session</h1>
          <p className="hidden text-sm text-gray-500 dark:text-gray-400 sm:block">25 minutes of focus, then a 5-minute breather.</p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
        <section className="card relative flex flex-col items-center overflow-hidden px-6 py-10">
          <div
            className={`pointer-events-none absolute -top-24 h-72 w-72 rounded-full blur-3xl transition-colors duration-700 ${
              isFocus ? 'bg-teal-200/50 dark:bg-teal-500/10' : 'bg-sky-200/50 dark:bg-sky-500/10'
            }`}
          />

          {/* Mode Toggles */}
          <div className="relative mb-10 grid w-64 grid-cols-2 rounded-2xl bg-slate-100 p-1 dark:bg-white/5">
            <button
              onClick={() => switchMode('focus')}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                isFocus ? 'bg-white text-teal-600 shadow-sm dark:bg-gray-800 dark:text-teal-300' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
              }`}
            >
              <Brain size={16} /> Focus
            </button>
            <button
              onClick={() => switchMode('break')}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                !isFocus ? 'bg-white text-sky-600 shadow-sm dark:bg-gray-800 dark:text-sky-300' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
              }`}
            >
              <Coffee size={16} /> Break
            </button>
          </div>

          {/* Timer Circle */}
          <div className="relative mb-10 w-full max-w-[300px]" style={{ aspectRatio: '1 / 1' }}>
            <svg className="h-full w-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
              <defs>
                <linearGradient id="focusRing" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={isFocus ? '#14b8a6' : '#38bdf8'} />
                  <stop offset="100%" stopColor={isFocus ? '#10b981' : '#6366f1'} />
                </linearGradient>
              </defs>
              <circle cx={center} cy={center} r={radius} strokeWidth={strokeWidth} fill="none" className="stroke-slate-100 dark:stroke-white/5" />
              <circle
                cx={center}
                cy={center}
                r={radius}
                stroke="url(#focusRing)"
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress / 100)}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {showCompletion ? (
                <div className="flex flex-col items-center animate-scale-in">
                  <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 text-white shadow-glow">
                    <CheckCircle size={32} />
                  </span>
                  <span className="font-display text-2xl font-bold text-gray-900 dark:text-white">Well done!</span>
                  <span className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">+1 focus streak</span>
                </div>
              ) : (
                <>
                  <span className="font-display text-6xl font-bold tabular-nums tracking-tight text-gray-900 dark:text-white sm:text-7xl">
                    {formatTime(timeLeft)}
                  </span>
                  <span
                    className={`mt-4 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest transition-colors ${
                      isActive
                        ? isFocus
                          ? 'bg-teal-500/10 text-teal-600 dark:text-teal-300'
                          : 'bg-sky-500/10 text-sky-600 dark:text-sky-300'
                        : 'bg-slate-100 text-gray-500 dark:bg-white/5 dark:text-gray-400'
                    }`}
                  >
                    {isActive ? (isFocus ? 'Focusing' : 'On break') : 'Paused'}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="relative flex items-center gap-6">
            <button onClick={resetTimer} className="btn-secondary h-14 w-14 rounded-2xl p-0" title="Reset timer" aria-label="Reset timer">
              <RotateCcw size={22} />
            </button>

            {!showCompletion ? (
              <button
                onClick={toggleTimer}
                aria-label={isActive ? 'Pause' : 'Start'}
                className={`flex h-20 w-20 items-center justify-center rounded-3xl text-white transition-all hover:-translate-y-0.5 active:scale-95 ${
                  isActive
                    ? 'bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-orange-500/30'
                    : isFocus
                      ? 'bg-gradient-to-br from-teal-500 to-emerald-500 shadow-glow'
                      : 'bg-gradient-to-br from-sky-400 to-indigo-500 shadow-lg shadow-indigo-500/30'
                }`}
              >
                {isActive ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
              </button>
            ) : (
              <button
                onClick={() => {
                  setShowCompletion(false);
                  switchMode('break');
                }}
                className="btn-primary px-8 py-4"
              >
                <Coffee size={18} /> Start break
              </button>
            )}
          </div>
        </section>

        <aside className="card p-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
              <Lightbulb size={20} />
            </span>
            <h2 className="font-bold text-gray-900 dark:text-white">Tips for a good session</h2>
          </div>
          <ol className="space-y-3">
            {TIPS.map((tip, i) => (
              <li key={tip} className="flex gap-3 text-sm text-gray-600 dark:text-gray-300">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-gray-500 dark:bg-white/5 dark:text-gray-400">
                  {i + 1}
                </span>
                {tip}
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-2xl bg-teal-50 p-4 text-sm text-teal-800 dark:bg-teal-500/10 dark:text-teal-200">
            Each completed focus session adds to your focus streak.
          </p>
        </aside>
      </div>
    </Layout>
  );
};

export default Focus;
