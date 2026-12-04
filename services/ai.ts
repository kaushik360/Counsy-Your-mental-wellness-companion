import { ChatMessage } from "../types";
import { supabase } from "./supabase";

/**
 * All AI requests go through our own server endpoint (/api/ai, see api/ai.ts),
 * which holds the Groq API key. The key is never sent to the browser.
 */
const callAI = async (payload: Record<string, unknown>): Promise<string | null> => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;

    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      console.warn('Counsy AI request failed:', res.status);
      return null;
    }

    const data = await res.json();
    return typeof data?.text === 'string' && data.text.trim() ? data.text : null;
  } catch (error) {
    console.error('Counsy AI request error:', error);
    return null;
  }
};

// --- Helper: offline responses (used when the AI can't be reached) ---
const getMockChatResponse = (userMessage: string, userName: string): string => {
  const lowerMsg = userMessage.toLowerCase();
  if (lowerMsg.includes('hello') || lowerMsg.includes('hi')) {
    return `Hello ${userName}! I'm having trouble connecting right now, but I'm still here to listen. How are you feeling?`;
  } else if (lowerMsg.includes('sad') || lowerMsg.includes('depressed') || lowerMsg.includes('lonely')) {
    return "I'm sorry you're feeling this way. Remember, this feeling is temporary, and you are stronger than you know.";
  } else if (lowerMsg.includes('anxious') || lowerMsg.includes('stress')) {
    return "Take a deep breath with me. Inhale... Exhale. Focus on this moment. You've got this.";
  } else if (lowerMsg.includes('thank')) {
    return "You're very welcome! I'm glad I could help.";
  }
  return "I hear you, and your feelings are valid. I'm having trouble connecting right now — tell me more, or try again in a moment?";
};

export interface CounselorReply {
  text: string;
  /** True when the AI couldn't be reached and an offline reply was used. */
  isFallback: boolean;
}

// --- Chat with Counselor ---
// `history` should include the user's new message as its last item, so the AI
// sees the whole recent conversation, not just the latest message.
export const getCounselorResponse = async (
  history: ChatMessage[],
  userName: string = 'Friend'
): Promise<CounselorReply> => {
  const messages = history
    .filter((m) => m.id !== 'init')
    .map((m) => ({ role: m.role, text: m.text }));

  const text = await callAI({ task: 'chat', messages, userName });
  if (text) return { text, isFallback: false };

  const lastUserMessage = [...history].reverse().find((m) => m.role === 'user')?.text || '';
  return { text: getMockChatResponse(lastUserMessage, userName), isFallback: true };
};

// --- Quick Mood Insight ---
export const getMoodInsight = async (mood: string): Promise<string> => {
  const text = await callAI({ task: 'mood', mood });
  return text || "Remember to take care of yourself today.";
};

// --- Journal Analysis ---
export const analyzeJournalEntry = async (text: string) => {
  const fallbackResponse = {
    moodSummary: "Unable to analyze entry at the moment",
    productivityInsight: "Keep writing to clear your mind.",
    recommendations: ["Try writing regularly to track your emotional patterns."]
  };

  if (!text.trim()) return fallbackResponse;

  const content = await callAI({ task: 'journal', text });
  if (!content) return fallbackResponse;

  // Parse the structured AI response
  let moodSummary = "Your emotions are valid and important.";
  let productivityInsight = "Journaling helps process thoughts and feelings.";
  let recommendations: string[] = ["Continue journaling regularly", "Practice self-compassion"];

  const moodMatch = content.match(/MOOD:\s*([^]*?)(?=INSIGHT:|$)/i);
  if (moodMatch) moodSummary = moodMatch[1].trim();

  const insightMatch = content.match(/INSIGHT:\s*([^]*?)(?=RECOMMENDATIONS:|$)/i);
  if (insightMatch) productivityInsight = insightMatch[1].trim();

  const recMatch = content.match(/RECOMMENDATIONS:\s*([^]*?)$/i);
  if (recMatch) {
    recommendations = recMatch[1].trim().split('\n')
      .map(line => line.replace(/^[-•*\d.]+\s*/, '').trim())
      .filter(line => line.length > 5)
      .slice(0, 3);
  }

  // Fallback parsing if the structured format wasn't followed
  if (!moodMatch && !insightMatch && !recMatch) {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 10);
    if (sentences.length >= 2) {
      moodSummary = sentences[0].trim() + ".";
      productivityInsight = sentences[1].trim() + ".";
      if (sentences.length > 2) {
        recommendations = sentences.slice(2, 5).map(s => s.trim() + ".");
      }
    }
  }

  return {
    moodSummary,
    productivityInsight,
    recommendations: recommendations.length > 0 ? recommendations : ["Continue journaling regularly", "Practice self-compassion"]
  };
};
