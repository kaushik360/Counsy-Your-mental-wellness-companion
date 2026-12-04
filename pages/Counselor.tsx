import React, { useState, useEffect, useRef } from 'react';
import Layout from '../components/Layout';
import { ArrowLeft, Mic, Send, MicOff, LifeBuoy, Sparkles, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ChatMessage, User } from '../types';
import { getChatHistory, saveChatMessage, getUser } from '../services/storage'; // Fallback
import { getChatHistory as getSupabaseChatHistory, saveChatMessage as saveSupabaseChatMessage } from '../services/database';
import { getCounselorResponse } from '../services/ai';
import { useAuth } from '../context/AuthContext';
import { CrisisAlert, CrisisSheet, looksLikeCrisis } from '../components/CrisisSupport';

const STARTERS = [
  "I'm stressed about my exams",
  "I can't focus on studying",
  'I feel lonely lately',
  "I can't sleep well",
];

const Avatar: React.FC<{ small?: boolean }> = ({ small }) => (
  <span
    className={`flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 text-white shadow-md shadow-teal-500/20 ${
      small ? 'h-8 w-8' : 'h-10 w-10'
    }`}
  >
    <Sparkles size={small ? 15 : 18} />
  </span>
);

const Counselor: React.FC = () => {
  const navigate = useNavigate();
  const { user: supabaseUser } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [aiOffline, setAiOffline] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const currentUser = supabaseUser || getUser();
    if (currentUser) {
      setUser(currentUser);
      loadChatHistory(currentUser);
    }
  }, [supabaseUser]);

  const loadChatHistory = async (currentUser: User) => {
    try {
      const history: ChatMessage[] = supabaseUser ? await getSupabaseChatHistory(currentUser.id) : getChatHistory();

      if (history.length === 0) {
        const initialMsg: ChatMessage = {
          id: 'init',
          role: 'model',
          text: `Hello ${currentUser.name}! I'm Counsy AI, here to support you. How are you feeling today?`,
          timestamp: new Date().toISOString(),
        };

        if (supabaseUser) {
          await saveSupabaseChatMessage(currentUser.id, initialMsg);
        } else {
          saveChatMessage(initialMsg);
        }

        setMessages([initialMsg]);
      } else {
        setMessages(history);
      }
    } catch (error) {
      console.error('Error loading chat history:', error);
      setMessages(getChatHistory());
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice input is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? prev + ' ' : '') + transcript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || !user || isTyping) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    // The AI gets the recent conversation including this new message, so it can follow along
    const conversation = [...messages, userMsg];
    setMessages(conversation);
    setInput('');
    setIsTyping(true);

    try {
      if (supabaseUser) {
        await saveSupabaseChatMessage(user.id, userMsg);
      } else {
        saveChatMessage(userMsg);
      }
    } catch (error) {
      console.error('Error saving user message:', error);
    }

    const reply = await getCounselorResponse(conversation, user.name);
    setAiOffline(reply.isFallback);

    const modelMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text: reply.text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, modelMsg]);

    try {
      if (supabaseUser) {
        await saveSupabaseChatMessage(user.id, modelMsg);
      } else {
        saveChatMessage(modelMsg);
      }
    } catch (error) {
      console.error('Error saving AI message:', error);
    }

    setIsTyping(false);
  };

  const formatTime = (isoString: string) => new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const showStarters = messages.length <= 1 && !isTyping;

  return (
    <Layout withNav mobileNav={false} width="full">
      <div className="flex h-[100dvh] flex-col">
        {/* Header */}
        <header className="glass sticky top-0 z-20 border-x-0 border-t-0 !border-b-slate-200/70 dark:!border-b-white/[0.06]">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 sm:px-6 lg:py-4">
            <button onClick={() => navigate('/home')} className="icon-btn lg:hidden" aria-label="Back to home">
              <ArrowLeft size={20} />
            </button>
            <Avatar />
            <div className="min-w-0 flex-1">
              <h1 className="font-display font-bold text-gray-900 dark:text-white">Counsy AI</h1>
              <p className="flex items-center gap-1.5 text-xs">
                <span className={`h-1.5 w-1.5 rounded-full ${aiOffline ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`} />
                <span className={aiOffline ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500 dark:text-gray-400'}>
                  {aiOffline ? 'Reconnecting…' : 'Online · here to listen'}
                </span>
              </p>
            </div>
            <button
              onClick={() => setShowHelp(true)}
              aria-label="Get urgent help"
              title="Need help now?"
              className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 ring-1 ring-rose-100 transition hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20"
            >
              <LifeBuoy size={16} />
              <span className="hidden sm:inline">Urgent help</span>
            </button>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto" ref={scrollRef}>
          <div className="mx-auto max-w-3xl space-y-5 px-4 py-6 sm:px-6">
            <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-[11px] font-medium text-gray-400 ring-1 ring-slate-200/70 dark:bg-white/5 dark:ring-white/10">
              <ShieldCheck size={12} /> Private conversation · not a substitute for professional care
            </div>

            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <React.Fragment key={msg.id}>
                  <div className={`flex w-full gap-2.5 animate-fade-in ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {!isUser && (
                      <div className="self-end">
                        <Avatar small />
                      </div>
                    )}
                    <div className={`flex max-w-[80%] flex-col sm:max-w-[70%] ${isUser ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`whitespace-pre-wrap px-4 py-3 text-[15px] leading-relaxed ${
                          isUser
                            ? 'rounded-3xl rounded-br-md bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-md shadow-teal-500/20'
                            : 'rounded-3xl rounded-bl-md border border-slate-200/70 bg-white text-gray-700 shadow-sm dark:border-white/[0.06] dark:bg-gray-800/80 dark:text-gray-100'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <span className="mt-1 px-2 text-[10px] text-gray-400">{formatTime(msg.timestamp)}</span>
                    </div>
                  </div>
                  {/* Show helplines straight away if a message suggests the person may be at risk */}
                  {isUser && looksLikeCrisis(msg.text) && <CrisisAlert />}
                </React.Fragment>
              );
            })}

            {isTyping && (
              <div className="flex w-full justify-start gap-2.5 animate-fade-in">
                <div className="self-end">
                  <Avatar small />
                </div>
                <div className="flex items-center gap-1 rounded-3xl rounded-bl-md border border-slate-200/70 bg-white px-4 py-4 shadow-sm dark:border-white/[0.06] dark:bg-gray-800/80">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400 [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400 [animation-delay:300ms]" />
                </div>
              </div>
            )}

            {showStarters && (
              <div className="pt-4 animate-fade-in">
                <p className="eyebrow mb-3 text-center">Not sure where to start?</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {STARTERS.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setInput(s);
                        inputRef.current?.focus();
                      }}
                      className="card card-hover rounded-2xl px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-gray-300"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="z-20 px-4 pb-4 pt-2 pb-safe sm:px-6 lg:pb-6">
          <div className="mx-auto max-w-3xl">
            <div className="glass flex items-center gap-2 rounded-full p-1.5 shadow-lift transition-all focus-within:ring-4 focus-within:ring-teal-500/10">
              <button
                onClick={toggleListening}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                className={`rounded-full p-2.5 transition-all ${
                  isListening ? 'animate-pulse bg-red-500 text-white shadow-md' : 'text-gray-500 hover:bg-slate-100 dark:text-gray-400 dark:hover:bg-white/5'
                }`}
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
              </button>

              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={isListening ? 'Listening…' : 'Share what’s on your mind…'}
                aria-label="Message Counsy AI"
                className="flex-1 appearance-none border-none bg-transparent text-[15px] text-gray-900 outline-none placeholder-gray-400 focus:ring-0 dark:text-gray-100"
                autoFocus
              />

              <button
                onClick={handleSend}
                disabled={!input.trim() || isTyping}
                aria-label="Send message"
                className={`rounded-full p-3 transition-all ${
                  input.trim() && !isTyping
                    ? 'bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-md shadow-teal-500/30 hover:scale-105 active:scale-95'
                    : 'cursor-not-allowed bg-slate-100 text-gray-400 dark:bg-white/5'
                }`}
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <CrisisSheet open={showHelp} onClose={() => setShowHelp(false)} />
    </Layout>
  );
};

export default Counselor;
