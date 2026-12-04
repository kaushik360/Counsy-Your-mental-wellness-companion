import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Sparkles, Flame, ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';

const HIGHLIGHTS = [
  { icon: Sparkles, title: 'A counselor that listens', text: 'Talk things through with Counsy AI, any time of day.' },
  { icon: BookOpen, title: 'Private journaling', text: 'Write freely and lock entries only you can open.' },
  { icon: Flame, title: 'Gentle habits', text: 'Daily check-ins, focus sessions and streaks that add up.' },
];

/**
 * Split-screen wrapper for sign-in style pages.
 * Desktop: brand panel on the left, form on the right. Mobile: just the form.
 */
const AuthShell: React.FC<{ children: React.ReactNode; backTo?: string }> = ({ children, backTo = '/' }) => {
  const navigate = useNavigate();

  return (
    <div className="app-bg min-h-screen w-full lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel (desktop) */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-teal-300/30 blur-3xl animate-blob" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-[28rem] w-[28rem] rounded-full bg-emerald-300/20 blur-3xl animate-blob [animation-delay:-6s]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />

        <div className="relative flex items-center gap-3">
          <div className="rounded-2xl bg-white/95 p-2 shadow-lg">
            <Logo size={34} />
          </div>
          <span className="font-display text-2xl font-bold tracking-tight">Counsy</span>
        </div>

        <div className="relative my-auto max-w-md py-12">
          <h2 className="font-display text-4xl font-bold leading-tight xl:text-5xl">
            A calmer mind,<br />one day at a time.
          </h2>
          <p className="mt-4 text-lg text-teal-50/80">
            Your private space to check in, reflect and recharge between classes, exams and everything else.
          </p>

          <ul className="mt-10 space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20 backdrop-blur">
                  <Icon size={20} />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-teal-50/75">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative flex items-center gap-2 text-sm text-teal-50/70">
          <ShieldCheck size={16} /> Your entries stay private to your account.
        </p>
      </aside>

      {/* Form side */}
      <section className="relative flex min-h-screen flex-col px-6 py-6 sm:px-10">
        <div className="pointer-events-none absolute -right-20 top-10 h-64 w-64 rounded-full bg-teal-200/40 blur-3xl dark:bg-teal-500/10 lg:hidden" />
        <button
          onClick={() => navigate(backTo)}
          className="icon-btn relative z-10 bg-white shadow-sm ring-1 ring-slate-200/70 dark:bg-gray-800 dark:ring-white/10"
          aria-label="Go back"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 animate-fade-in">
          {children}
        </div>
      </section>
    </div>
  );
};

export default AuthShell;
