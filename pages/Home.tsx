import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import BottomNav from '../components/BottomNav';
import { useAuth } from '../context/AuthContext';
import { getUser, saveMood, getMoods } from '../services/storage'; // Import old storage for fallback
import { getMoods as getSupabaseMoods, saveMood as saveSupabaseMood } from '../services/database';
import { getMoodInsight } from '../services/ai';
import { User, MoodEntry } from '../types';
import { PenTool, Brain, Zap, Target, Laugh, Smile, Meh, Frown, Moon, CheckCircle, LifeBuoy, ChevronRight } from 'lucide-react';
import { CrisisSheet } from '../components/CrisisSupport';
import { useNavigate } from 'react-router-dom';
import { localDateKey } from '../utils/date';

const MOODS = [
  { label: 'Ecstatic', icon: Laugh, color: 'text-yellow-500' },
  { label: 'Happy', icon: Smile, color: 'text-teal-500' },
  { label: 'Neutral', icon: Meh, color: 'text-gray-400' },
  { label: 'Sad', icon: Frown, color: 'text-blue-400' },
  { label: 'Anxious', icon: Zap, color: 'text-purple-400' },
  { label: 'Focused', icon: Brain, color: 'text-indigo-500' },
  { label: 'Sleepy', icon: Moon, color: 'text-indigo-300' },
];

const Home: React.FC = () => {
  const { user: supabaseUser, loading } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedInsight, setSubmittedInsight] = useState<string | null>(null);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [showHelp, setShowHelp] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    console.log('Home page loading...', { supabaseUser, loading });
    
    // Try Supabase user first, then fallback to localStorage
    let currentUser = supabaseUser;
    if (!currentUser) {
      currentUser = getUser(); // Fallback to localStorage
      console.log('Using localStorage user:', currentUser);
    }
    
    if (!currentUser) {
      console.log('No user found, redirecting to auth');
      navigate('/auth');
      return;
    }

    console.log('Setting user:', currentUser);
    setUser(currentUser);
    loadMoods(currentUser);
  }, [supabaseUser, loading, navigate]);

  const loadMoods = async (currentUser: User) => {
    if (!currentUser) return;
    
    try {
      let userMoods: MoodEntry[] = [];
      
      // Try Supabase first, fallback to localStorage
      if (supabaseUser) {
        userMoods = await getSupabaseMoods(currentUser.id);
      } else {
        userMoods = getMoods(); // Fallback to localStorage
      }
      
      setMoods(userMoods);

      // Check if already checked in today
      if (userMoods.length > 0) {
        const latest = userMoods[0];
        const todayStr = localDateKey();
        const latestStr = localDateKey(latest.timestamp);

        if (todayStr === latestStr) {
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
    
    try {
      // Get AI insight first
      const insight = await getMoodInsight(selectedMood);
      
      const entry: Omit<MoodEntry, 'id'> = {
        mood: selectedMood as any,
        timestamp: new Date().toISOString(),
        aiInsight: insight
      };

      // Try Supabase first, fallback to localStorage
      if (supabaseUser) {
        await saveSupabaseMood(user.id, entry);
      } else {
        const moodWithId: MoodEntry = {
          id: Date.now().toString(),
          ...entry
        };
        saveMood(moodWithId);
      }
      
      setSubmittedInsight(insight);
      
      // Reload moods to update the list
      await loadMoods(user);
    } catch (error) {
      console.error('Error saving mood:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetCheckIn = () => {
    // Optional: Only used if we want to force re-entry, but for now we keep it locked per requirement
    // setSelectedMood(null);
    // setSubmittedInsight(null);
    navigate('/journal'); // Redirect to journal if they try to close
  };

  if (loading && !getUser()) {
    return (
      <Layout className="bg-gray-50/50 dark:bg-gray-900 pb-20">
        <div className="flex items-center justify-center h-screen">
          <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </Layout>
    );
  }

  if (!user) {
    // If no user found in either Supabase or localStorage, redirect to auth
    if (!loading && !getUser()) {
      navigate('/auth');
    }
    return null;
  }

  return (
    <Layout className="bg-gray-50/50 dark:bg-gray-900 pb-20">
      {/* Header */}
      <div className="px-6 pt-12 pb-4 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 transition-colors duration-200">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Good Morning, {user.name}</h1>
          <img src={user.avatarUrl} alt="Avatar" className="w-10 h-10 rounded-full border-2 border-white dark:border-gray-700 shadow-sm" />
        </div>
      </div>

      <div className="p-6 space-y-6">
        
        {/* Mood Check-in Card */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-soft border border-gray-100 dark:border-gray-700 transition-colors duration-200">
          {!submittedInsight ? (
            <>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6 text-center">How are you feeling today?</h2>
              <div className="grid grid-cols-3 gap-y-6 gap-x-2">
                {MOODS.map((mood) => {
                   const Icon = mood.icon;
                   const isSelected = selectedMood === mood.label;
                   return (
                     <button
                      key={mood.label}
                      onClick={() => handleMoodSelect(mood.label)}
                      className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
                        isSelected ? 'bg-teal-50 dark:bg-teal-900/50 scale-105 ring-2 ring-teal-500' : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                      }`}
                     >
                       <Icon size={32} className={`mb-2 ${mood.color}`} strokeWidth={1.5} />
                       <span className={`text-xs font-medium ${isSelected ? 'text-teal-700 dark:text-teal-300' : 'text-gray-500 dark:text-gray-400'}`}>
                         {mood.label}
                       </span>
                     </button>
                   )
                })}
              </div>
              <div className="mt-8 border-t border-gray-100 dark:border-gray-700 pt-6">
                <button
                  disabled={!selectedMood || isSubmitting}
                  onClick={submitMood}
                  className={`w-full py-3.5 rounded-2xl font-bold text-white transition-all shadow-lg shadow-teal-500/20 ${
                    selectedMood 
                      ? 'bg-gradient-to-r from-teal-500 to-teal-400 hover:shadow-teal-500/30' 
                      : 'bg-gray-300 dark:bg-gray-700 cursor-not-allowed'
                  }`}
                >
                  {isSubmitting ? 'Saving...' : 'Log Check-in'}
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center text-center animate-fade-in">
              <div className="w-16 h-16 bg-teal-100 dark:bg-teal-900 rounded-full flex items-center justify-center mb-4 text-teal-600 dark:text-teal-400">
                <CheckCircle size={32} />
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Check-in Complete!</h2>
              <div className="bg-teal-50 dark:bg-teal-900/20 p-4 rounded-2xl border border-teal-100 dark:border-teal-800 mb-6 w-full">
                <p className="text-sm text-teal-800 dark:text-teal-200 font-medium leading-relaxed">
                  "{submittedInsight}"
                </p>
              </div>
              <div className="flex flex-col w-full gap-3">
                <button 
                  onClick={() => navigate('/journal')}
                  className="w-full py-3.5 bg-teal-500 text-white font-bold rounded-2xl shadow-lg shadow-teal-500/20 hover:bg-teal-600"
                >
                  Continue to Journal
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Urgent help */}
        <button
          onClick={() => setShowHelp(true)}
          className="w-full flex items-center gap-4 p-4 rounded-2xl bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-800/40 text-left hover:border-rose-200 dark:hover:border-rose-700 transition-colors"
        >
          <div className="w-10 h-10 shrink-0 rounded-full bg-white dark:bg-rose-900/40 text-rose-500 flex items-center justify-center">
            <LifeBuoy size={20} />
          </div>
          <div className="flex-1">
            <p className="font-bold text-sm text-gray-900 dark:text-white">Need to talk to someone now?</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Free, confidential helplines — 24/7</p>
          </div>
          <ChevronRight size={18} className="text-rose-300" />
        </button>

        {/* Quick Actions */}
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => navigate('/journal')}
              className="bg-white dark:bg-gray-800 p-5 rounded-3xl shadow-soft border border-gray-100 dark:border-gray-700 flex flex-col items-center text-center hover:border-teal-200 dark:hover:border-teal-700 transition-colors"
            >
              <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center mb-3 text-teal-600 dark:text-teal-400">
                <PenTool size={24} />
              </div>
              <h4 className="font-bold text-gray-900 dark:text-white">Journal</h4>
              <p className="text-xs text-gray-400 mt-1">Write down your thoughts</p>
            </button>

            <button 
               onClick={() => navigate('/focus')}
               className="bg-white dark:bg-gray-800 p-5 rounded-3xl shadow-soft border border-gray-100 dark:border-gray-700 flex flex-col items-center text-center hover:border-teal-200 dark:hover:border-teal-700 transition-colors"
            >
              <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center mb-3 text-teal-600 dark:text-teal-400">
                <Target size={24} />
              </div>
              <h4 className="font-bold text-gray-900 dark:text-white">Focus Mode</h4>
              <p className="text-xs text-gray-400 mt-1">Minimize distractions</p>
            </button>

            <button 
               onClick={() => navigate('/counselor')}
               className="bg-white dark:bg-gray-800 p-5 rounded-3xl shadow-soft border border-gray-100 dark:border-gray-700 flex flex-col items-center text-center hover:border-teal-200 dark:hover:border-teal-700 transition-colors"
            >
              <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center mb-3 text-teal-600 dark:text-teal-400">
                <Brain size={24} />
              </div>
              <h4 className="font-bold text-gray-900 dark:text-white">Counsy AI</h4>
              <p className="text-xs text-gray-400 mt-1">Get instant support</p>
            </button>

            <button 
               onClick={() => navigate('/streaks')}
               className="bg-white dark:bg-gray-800 p-5 rounded-3xl shadow-soft border border-gray-100 dark:border-gray-700 flex flex-col items-center text-center hover:border-teal-200 dark:hover:border-teal-700 transition-colors"
            >
              <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center mb-3 text-teal-600 dark:text-teal-400">
                <Zap size={24} />
              </div>
              <h4 className="font-bold text-gray-900 dark:text-white">Streaks</h4>
              <p className="text-xs text-gray-400 mt-1">Track your progress</p>
            </button>
          </div>
        </div>

      </div>
      <CrisisSheet open={showHelp} onClose={() => setShowHelp(false)} />
      <BottomNav />
    </Layout>
  );
};

export default Home;