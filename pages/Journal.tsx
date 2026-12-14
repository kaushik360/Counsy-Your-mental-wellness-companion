import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { PenLine, Lock, Unlock, Sparkles, Laugh, Smile, Meh, Frown, Zap, Brain, Moon, BookOpen } from 'lucide-react';
import { getUser } from '../services/storage'; // Fallback for localStorage
import { getJournals as getSupabaseJournals, saveJournal as saveSupabaseJournal } from '../services/database';
import { getJournals, saveJournal } from '../services/storage'; // Fallback
import { analyzeJournalEntry } from '../services/ai';
import { JournalEntry, User } from '../types';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';

const TAGS = ['Stress', 'Study', 'Routine', 'Thoughts', 'Work', 'Family', 'Relationships', 'Gratitude'];

const MOOD_ICONS = [
  { label: 'Ecstatic', icon: Laugh, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-500/10' },
  { label: 'Happy', icon: Smile, color: 'text-teal-500', bg: 'bg-teal-50 dark:bg-teal-500/10' },
  { label: 'Neutral', icon: Meh, color: 'text-slate-400', bg: 'bg-slate-100 dark:bg-white/5' },
  { label: 'Sad', icon: Frown, color: 'text-sky-500', bg: 'bg-sky-50 dark:bg-sky-500/10' },
  { label: 'Anxious', icon: Zap, color: 'text-violet-500', bg: 'bg-violet-50 dark:bg-violet-500/10' },
  { label: 'Focused', icon: Brain, color: 'text-indigo-500', bg: 'bg-indigo-50 dark:bg-indigo-500/10' },
  { label: 'Sleepy', icon: Moon, color: 'text-indigo-300', bg: 'bg-indigo-50/60 dark:bg-indigo-400/10' },
];

const Journal: React.FC = () => {
  const { user: supabaseUser } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'Today' | 'History'>('Today');
  const [content, setContent] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [entryMood, setEntryMood] = useState<string>('Neutral');
  const [isLocked, setIsLocked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pastEntries, setPastEntries] = useState<JournalEntry[]>([]);
  // Locked entries stay hidden until the user re-enters their password (for this visit only)
  const [lockedUnlocked, setLockedUnlocked] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !unlockPassword) return;
    setIsUnlocking(true);
    setUnlockError(null);

    let ok = false;
    if (supabaseUser) {
      const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: unlockPassword });
      ok = !error;
    } else {
      ok = !!user.password && user.password === unlockPassword;
    }

    setIsUnlocking(false);
    if (ok) {
      setLockedUnlocked(true);
      setShowUnlock(false);
      setUnlockPassword('');
    } else {
      setUnlockError('That password is not correct.');
    }
  };

  useEffect(() => {
    // Get user from Supabase or localStorage
    const currentUser = supabaseUser || getUser();
    if (currentUser) {
      setUser(currentUser);
      loadJournals(currentUser);
    }
  }, [supabaseUser]);

  const loadJournals = async (currentUser: User) => {
    try {
      const journals: JournalEntry[] = supabaseUser ? await getSupabaseJournals(currentUser.id) : getJournals();
      setPastEntries(journals);
    } catch (error) {
      console.error('Error loading journals:', error);
      setPastEntries(getJournals());
    }
  };

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSave = async () => {
    if (!content.trim() || !user) return;
    setIsSaving(true);
    setSaveError(null);

    try {
      const analysis = await analyzeJournalEntry(content);

      const newEntry: Omit<JournalEntry, 'id'> = {
        content,
        timestamp: new Date().toISOString(),
        tags: selectedTags,
        mood: entryMood,
        isLocked,
        aiAnalysis: analysis,
      };

      if (supabaseUser) {
        await saveSupabaseJournal(user.id, newEntry);
      } else {
        saveJournal({ id: Date.now().toString(), ...newEntry });
      }

      await loadJournals(user);

      // Reset form
      setContent('');
      setSelectedTags([]);
      setEntryMood('Neutral');
      setActiveTab('History');
    } catch (error) {
      console.error('Error saving journal:', error);
      setSaveError("We couldn't save your entry. Check your connection and try again; your writing is still here.");
    } finally {
      setIsSaving(false);
    }
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <Layout withNav width="wide" className="px-5 pt-8 sm:px-8 lg:px-10 lg:pt-12">
      {/* Header */}
      <header className="mb-6 flex items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-lg">
          <PenLine size={22} />
        </span>
        <div>
          <h1 className="page-title">Daily journal</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">A quiet place for whatever's on your mind.</p>
        </div>
      </header>

      {/* Mobile tabs */}
      <div className="mb-6 grid grid-cols-2 rounded-2xl bg-slate-100 p-1 dark:bg-white/5 lg:hidden">
        {(['Today', 'History'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
              activeTab === tab ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {tab === 'Today' ? 'Write today' : `Past entries${pastEntries.length ? ` · ${pastEntries.length}` : ''}`}
          </button>
        ))}
      </div>

      <div className="grid gap-8 pb-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
        {/* Editor */}
        <section className={`${activeTab === 'Today' ? 'block' : 'hidden'} space-y-5 animate-fade-in lg:sticky lg:top-8 lg:block`}>
          <div className="card p-2 transition-all focus-within:ring-4 focus-within:ring-teal-500/10 focus-within:border-teal-300 dark:focus-within:border-teal-700">
            <div className="flex items-center justify-between px-4 pt-3">
              <span className="eyebrow">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              </span>
              <button
                onClick={() => setIsLocked(!isLocked)}
                aria-pressed={isLocked}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isLocked
                    ? 'bg-teal-500/10 text-teal-700 dark:text-teal-300'
                    : 'text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                {isLocked ? <Lock size={14} /> : <Unlock size={14} />}
                {isLocked ? 'Private' : 'Lock entry'}
              </button>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[220px] w-full resize-none border-none bg-transparent px-4 py-3 text-base leading-relaxed text-gray-800 outline-none placeholder-gray-400 focus:ring-0 dark:text-gray-100 lg:min-h-[280px]"
              placeholder="What's on your mind today?"
            />
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-xs text-gray-400 dark:border-white/[0.06]">
              <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
              <span className="flex items-center gap-1"><Sparkles size={12} /> AI reflection on save</span>
            </div>
          </div>

          {/* Mood */}
          <div>
            <p className="eyebrow mb-3">How does this entry feel?</p>
            <div className="flex flex-wrap gap-2">
              {MOOD_ICONS.map(({ label, icon: Icon, color, bg }) => {
                const active = entryMood === label;
                return (
                  <button
                    key={label}
                    onClick={() => setEntryMood(label)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                      active
                        ? 'border-teal-400 bg-teal-500/10 text-teal-700 dark:text-teal-300'
                        : 'border-slate-200 bg-white text-gray-500 hover:border-teal-200 dark:border-white/10 dark:bg-gray-800/60 dark:text-gray-400'
                    }`}
                  >
                    <span className={`flex h-5 w-5 items-center justify-center rounded-md ${bg}`}>
                      <Icon size={13} className={color} />
                    </span>
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tags */}
          <div>
            <p className="eyebrow mb-3">Tags</p>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    aria-pressed={active}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                      active
                        ? 'border-transparent bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-md shadow-teal-500/20'
                        : 'border-slate-200 bg-white text-gray-500 hover:border-teal-200 dark:border-white/10 dark:bg-gray-800/60 dark:text-gray-400'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>

          {saveError && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300">{saveError}</p>
          )}

          <button onClick={handleSave} disabled={isSaving || !content.trim()} className="btn-primary w-full py-4">
            {isSaving ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Reflecting on your entry…
              </>
            ) : (
              <>
                <Sparkles size={18} /> Save & reflect
              </>
            )}
          </button>
        </section>

        {/* History */}
        <section className={`${activeTab === 'History' ? 'block' : 'hidden'} animate-fade-in lg:block`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Past entries <span className="font-medium text-gray-400">{pastEntries.length || ''}</span>
            </h2>
            {pastEntries.some((e) => e.isLocked) &&
              (lockedUnlocked ? (
                <button onClick={() => setLockedUnlocked(false)} className="btn-ghost px-2 text-xs text-teal-600 dark:text-teal-400">
                  <Lock size={13} /> Hide locked
                </button>
              ) : (
                <button onClick={() => setShowUnlock(true)} className="btn-ghost px-2 text-xs text-teal-600 dark:text-teal-400">
                  <Unlock size={13} /> Unlock private
                </button>
              ))}
          </div>

          {pastEntries.length === 0 && (
            <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
              <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-gray-400 dark:bg-white/5">
                <BookOpen size={26} />
              </span>
              <p className="font-semibold text-gray-700 dark:text-gray-200">No entries yet</p>
              <p className="mt-1 text-sm text-gray-400">Your first reflection will show up here.</p>
            </div>
          )}

          <div className="space-y-4 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto lg:pr-2">
            {pastEntries.map((entry) => {
              const MoodIconObj = MOOD_ICONS.find((m) => m.label === entry.mood) || MOOD_ICONS[2];
              const MIcon = MoodIconObj.icon;
              const isHidden = entry.isLocked && !lockedUnlocked;

              return (
                <article key={entry.id} className="card card-hover p-5">
                  <div className="mb-3 flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${MoodIconObj.bg} ${MoodIconObj.color}`}>
                        <MIcon size={20} />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                          {new Date(entry.timestamp).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })}
                        </h3>
                        <p className="text-xs text-gray-400">
                          {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {entry.mood}
                        </p>
                      </div>
                    </div>
                    {entry.isLocked && (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-300">
                        <Lock size={13} />
                      </span>
                    )}
                  </div>

                  <div className="relative">
                    <p className={`mb-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300 ${isHidden ? 'select-none blur-sm' : ''}`}>
                      {isHidden ? 'This entry is locked for privacy. Unlock to read it.' : entry.content}
                    </p>
                    {isHidden && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <button
                          onClick={() => setShowUnlock(true)}
                          className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 shadow-sm hover:text-teal-600 dark:border-white/10 dark:bg-gray-900 dark:text-gray-300"
                        >
                          <Lock size={12} /> Locked · tap to unlock
                        </button>
                      </div>
                    )}
                  </div>

                  {entry.tags.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {entry.tags.map((t) => (
                        <span key={t} className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-gray-500 dark:bg-white/5 dark:text-gray-400">
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}

                  {entry.aiAnalysis && !isHidden && (
                    <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-emerald-50/50 p-4 dark:border-teal-500/20 dark:from-teal-500/10 dark:to-transparent">
                      <div className="mb-2 flex items-center gap-2 text-teal-700 dark:text-teal-300">
                        <Sparkles size={14} />
                        <span className="text-xs font-bold uppercase tracking-wide">AI reflection</span>
                      </div>
                      <p className="text-sm leading-snug text-gray-700 dark:text-gray-200">{entry.aiAnalysis.moodSummary}</p>
                      {entry.aiAnalysis.recommendations && entry.aiAnalysis.recommendations.length > 0 && (
                        <p className="mt-2 text-sm italic leading-snug text-gray-500 dark:text-gray-400">
                          Try: {entry.aiAnalysis.recommendations[0]}
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {showUnlock && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center"
          onClick={() => {
            setShowUnlock(false);
            setUnlockError(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="unlock-title"
        >
          <form
            onSubmit={handleUnlock}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-t-3xl bg-white p-6 pb-8 shadow-2xl animate-scale-in dark:bg-gray-900 sm:rounded-3xl"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-300">
                <Lock size={20} />
              </span>
              <h2 id="unlock-title" className="text-lg font-bold text-gray-900 dark:text-white">Unlock private entries</h2>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Enter your account password to view your locked journal entries.</p>
            <input
              type="password"
              autoComplete="current-password"
              autoFocus
              value={unlockPassword}
              onChange={(e) => setUnlockPassword(e.target.value)}
              placeholder="Password"
              aria-label="Account password"
              className="input"
            />
            {unlockError && <p className="text-sm text-red-600 dark:text-red-400">{unlockError}</p>}
            <button type="submit" disabled={isUnlocking || !unlockPassword} className="btn-primary w-full">
              {isUnlocking ? 'Checking…' : 'Unlock'}
            </button>
          </form>
        </div>
      )}
    </Layout>
  );
};

export default Journal;
