import React from 'react';
import { Phone, X, LifeBuoy, HeartHandshake } from 'lucide-react';

/**
 * Crisis / urgent help resources for students in India.
 * Keep these numbers verified: Tele-MANAS is the Government of India's free,
 * 24/7 mental health helpline; 112 is the national emergency number.
 */
export const HELPLINES = [
  {
    name: 'Tele-MANAS',
    detail: 'Free, confidential mental health support · 24/7 · many Indian languages',
    number: '14416',
    altNumber: '1-800-891-4416',
  },
  {
    name: 'Emergency',
    detail: 'If you or someone else is in immediate danger',
    number: '112',
  },
];

/**
 * Words that suggest someone may be at risk. Used to show help resources
 * immediately in the chat — the AI is also instructed to respond with them.
 */
const CRISIS_PATTERN =
  /\b(suicid\w*|kill (?:my ?self|me)|end (?:my life|it all)|want(?:ed)? to die|wanna die|don'?t want to (?:live|be alive)|self[- ]?harm|hurt(?:ing)? myself|cut(?:ting)? myself|no reason to live|better off dead|take my (?:own )?life)\b/i;

export const looksLikeCrisis = (text: string): boolean => CRISIS_PATTERN.test(text);

/** Inline card with helpline buttons, used in chat and on the help sheet. */
export const HelplineList: React.FC = () => (
  <div className="space-y-3">
    {HELPLINES.map((line) => (
      <a
        key={line.number}
        href={`tel:${line.number}`}
        className="flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 hover:border-teal-300 dark:hover:border-teal-600 transition-colors"
      >
        <div className="w-11 h-11 shrink-0 rounded-full bg-teal-500 text-white flex items-center justify-center">
          <Phone size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-900 dark:text-white">
            {line.name} · <span className="text-teal-600 dark:text-teal-400">{line.number}</span>
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug">{line.detail}</p>
          {line.altNumber && (
            <p className="text-xs text-gray-400 mt-0.5">Also: {line.altNumber}</p>
          )}
        </div>
      </a>
    ))}
  </div>
);

/** Short alert shown in the chat when a message looks like a crisis. */
export const CrisisAlert: React.FC = () => (
  <div className="mx-auto max-w-[90%] bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-800/40 rounded-2xl p-4 animate-fade-in">
    <div className="flex items-center gap-2 mb-2 text-rose-700 dark:text-rose-300">
      <HeartHandshake size={18} />
      <p className="font-bold text-sm">You don't have to go through this alone</p>
    </div>
    <p className="text-xs text-rose-800/80 dark:text-rose-200/80 mb-3 leading-relaxed">
      If you're thinking about hurting yourself, please talk to someone right now. These calls are free and confidential.
    </p>
    <HelplineList />
  </div>
);

/** Full-screen help sheet opened from "Need help now?" buttons. */
export const CrisisSheet: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="crisis-sheet-title"
    >
      <div
        className="w-full max-w-md bg-gray-50 dark:bg-gray-900 rounded-t-3xl sm:rounded-3xl p-6 pb-8 shadow-2xl animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-300 flex items-center justify-center">
              <LifeBuoy size={20} />
            </div>
            <h2 id="crisis-sheet-title" className="text-lg font-bold text-gray-900 dark:text-white">Need help right now?</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-2 -mr-2 rounded-full text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800">
            <X size={20} />
          </button>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-5 leading-relaxed">
          Counsy AI is here to listen, but it isn't a substitute for a real person. If you feel overwhelmed, unsafe, or are thinking about hurting yourself, please call:
        </p>
        <HelplineList />
        <p className="text-xs text-gray-400 mt-5 leading-relaxed">
          You can also reach out to a trusted friend, family member, teacher, or your college counselor.
        </p>
      </div>
    </div>
  );
};
