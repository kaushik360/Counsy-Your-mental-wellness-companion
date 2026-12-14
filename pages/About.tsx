import React from 'react';
import Layout from '../components/Layout';
import { ArrowLeft, Heart, Leaf, Star, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';

const REASONS = [
  'Because your mental health matters as much as your marks.',
  'Because you deserve to feel seen, heard, and supported.',
  'Because no student should face their toughest days alone.',
];

const About: React.FC = () => {
  const navigate = useNavigate();

  return (
    <Layout width="narrow" className="px-5 pb-16 sm:px-8">
      <header className="flex items-center gap-3 py-6">
        <button onClick={() => navigate(-1)} className="icon-btn bg-white shadow-sm ring-1 ring-slate-200/70 dark:bg-gray-800 dark:ring-white/10" aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-display text-xl font-bold text-gray-900 dark:text-white">About Counsy</h1>
      </header>

      <div className="animate-fade-in space-y-6">
        <section className="card relative overflow-hidden p-8 text-center">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-teal-200/40 blur-3xl dark:bg-teal-500/10" />
          <Logo size={84} className="relative mx-auto justify-center" />
          <h2 className="relative mt-4 font-display text-3xl font-bold text-gray-900 dark:text-white">
            Your <span className="text-gradient">wellness companion</span>
          </h2>
          <p className="relative mx-auto mt-3 max-w-lg text-gray-500 dark:text-gray-400">
            A gentle presence that listens, guides, and lifts you when the journey gets overwhelming.
          </p>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="card p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-100 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300">
              <Leaf size={20} />
            </span>
            <h3 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">What Counsy is</h3>
            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
              A student-first mental wellness companion built to support you through the pressure, loneliness, and confusion that come with competitive exam prep.
            </p>
            <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
              In a world where students are expected to handle everything alone, Counsy is there to listen.
            </p>
          </section>

          <section className="card p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-500 dark:bg-rose-500/15 dark:text-rose-300">
              <Heart size={20} />
            </span>
            <h3 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">Why it exists</h3>
            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
              Thousands of students struggle silently with burnout, anxiety, and isolation. Counsy is built to change that.
            </p>
            <ul className="mt-3 space-y-2">
              {REASONS.map((r) => (
                <li key={r} className="flex gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                  {r}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="card p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
            <ShieldCheck size={20} />
          </span>
          <h3 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">Your privacy</h3>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
            <li className="flex gap-2"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />Your journal, moods and chats are stored in a secure database, and only your account can read them.</li>
            <li className="flex gap-2"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />To write replies and reflections, the text of your chat messages and journal entries is sent to our AI provider, Groq. Avoid sharing details you'd want to keep fully offline, like your full name, phone number or address.</li>
            <li className="flex gap-2"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />We don't sell your data or show ads.</li>
            <li className="flex gap-2"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />You can delete your account and everything in it at any time from Profile → Delete my account.</li>
          </ul>
          <p className="mt-4 rounded-2xl bg-rose-50 p-4 text-sm leading-6 text-rose-800 dark:bg-rose-500/10 dark:text-rose-200">
            Counsy is not a replacement for professional help or emergency services. If you are in crisis in India, call Tele-MANAS on <a className="font-semibold underline" href="tel:14416">14416</a> (free, 24/7) or <a className="font-semibold underline" href="tel:112">112</a>.
          </p>
        </section>

        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-500 via-teal-600 to-emerald-600 p-8 text-white shadow-glow">
          <div className="pointer-events-none absolute -bottom-20 -right-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <Star size={20} className="fill-current" /> Our promise
          </h3>
          <p className="mt-3 max-w-xl leading-7 text-teal-50/90">
            Counsy is more than an app. It's a companion for your late-night study sessions, your moments of doubt, your small wins, and your journey forward.
          </p>
          <p className="mt-5 border-t border-white/20 pt-5 font-semibold">
            With Counsy, every student gets the emotional support they deserve.
          </p>
        </section>

        <div className="pt-4 text-center text-xs text-gray-400">
          <p>Version 1.0.0</p>
          <p className="mt-1">Made with care for students</p>
        </div>
      </div>
    </Layout>
  );
};

export default About;
