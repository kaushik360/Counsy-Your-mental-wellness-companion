/**
 * Server-side AI endpoint (Vercel Function at /api/ai).
 *
 * The Groq API key only lives here, on the server, so it is never shipped to
 * the browser. Callers must be signed in: the Supabase access token sent in
 * the Authorization header is checked before anything is forwarded to Groq.
 *
 * Prompts are built here from a fixed set of tasks, so this endpoint can't be
 * used as a general-purpose free LLM proxy.
 *
 * Request:  POST { task: 'chat', messages: {role:'user'|'model', text}[], userName }
 *           POST { task: 'mood', mood }
 *           POST { task: 'journal', text }
 * Response: { text: string }
 */

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
// Groq retires models from time to time (llama-3.1-8b-instant was removed), so we try
// a list in order and move to the next one if Groq says a model doesn't exist.
// Set GROQ_MODEL in the environment to put a different model first without a code change.
const MODELS = [
  process.env.GROQ_MODEL,
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
].filter((m, i, all): m is string => !!m && all.indexOf(m) === i);

// gpt-oss models "think" before answering; keep that short so replies stay fast
// and the thinking doesn't use up the reply length limit.
const modelOptions = (model: string) =>
  model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {};

const MAX_TEXT = 2000; // characters per message
const MAX_HISTORY = 12; // messages of chat history sent to the model

const CRISIS_GUIDANCE = `Safety rule (highest priority): if the user mentions suicide, self-harm, wanting to die, or being in danger, respond with warmth and without judgement, tell them they don't have to go through this alone, and clearly encourage them to reach out right now to Tele-MANAS (call 14416, free, 24/7, India) or emergency services (112), and to a trusted person nearby. Do not give any method information.`;

type ChatTurn = { role: 'user' | 'model'; text: string };
type GroqMessage = { role: 'system' | 'user' | 'assistant'; content: string };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const clip = (value: unknown, max = MAX_TEXT): string => String(value ?? '').slice(0, max);

/** Returns the signed-in user's id, or null if the token is missing or invalid. */
async function getSignedInUserId(authHeader: string | null): Promise<string | null> {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!authHeader?.startsWith('Bearer ') || !url || !anonKey) return null;

  const res = await fetch(`${url.replace(/\/$/, '')}/auth/v1/user`, {
    headers: { Authorization: authHeader, apikey: anonKey },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return null;
  const user: any = await res.json().catch(() => null);
  return typeof user?.id === 'string' ? user.id : null;
}

// Per-user rate limit so one account can't burn through the shared Groq quota.
// It lives in this function instance's memory: Vercel reuses warm instances, so this
// catches bursts and scripted abuse, while Groq's own limits remain the hard ceiling.
const LIMITS = [
  { windowMs: 60_000, max: 15 }, // 15 requests a minute
  { windowMs: 24 * 60 * 60_000, max: 300 }, // 300 requests a day
];
const MAX_WINDOW = Math.max(...LIMITS.map((l) => l.windowMs));
const requestLog = new Map<string, number[]>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const recent = (requestLog.get(userId) || []).filter((t) => now - t < MAX_WINDOW);
  const limited = LIMITS.some(({ windowMs, max }) => recent.filter((t) => now - t < windowMs).length >= max);
  if (!limited) recent.push(now);
  requestLog.set(userId, recent);
  // Keep memory bounded on long-lived instances
  if (requestLog.size > 5000) {
    for (const [id, times] of requestLog) {
      if (!times.some((t) => now - t < MAX_WINDOW)) requestLog.delete(id);
    }
  }
  return limited;
}

function buildMessages(body: any): { messages: GroqMessage[]; maxTokens: number } | null {
  switch (body?.task) {
    case 'chat': {
      const userName = clip(body.userName || 'Friend', 60);
      const history: ChatTurn[] = Array.isArray(body.messages) ? body.messages.slice(-MAX_HISTORY) : [];
      const system = `You are a compassionate, empathetic, and professional student wellness counselor named "Counsy AI".
Your goal is to provide emotional support, stress management tips, and academic motivation.

The user's name is "${userName}". Address them by name occasionally to create a personal connection.

Instructions:
- Always identify yourself as "Counsy AI" if asked.
- Keep responses warm, short (under 80 words), and conversational.
- Remember and refer back to what the user said earlier in the conversation.
- Validate feelings first, then offer actionable advice if appropriate.
- Do not diagnose medical conditions; suggest professional help when it would genuinely help.
- Use emojis sparingly.

${CRISIS_GUIDANCE}`;
      const turns: GroqMessage[] = history
        .filter((m) => m && (m.role === 'user' || m.role === 'model') && m.text)
        .map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: clip(m.text) }));
      if (!turns.length || turns[turns.length - 1].role !== 'user') return null;
      return { messages: [{ role: 'system', content: system }, ...turns], maxTokens: 400 };
    }

    case 'mood': {
      const mood = clip(body.mood, 40);
      if (!mood) return null;
      return {
        messages: [
          { role: 'system', content: 'You are a supportive wellness counselor. Give brief, encouraging insights.' },
          { role: 'user', content: `The user is feeling "${mood}". Give a 1-sentence supportive insight or micro-tip for a student.` },
        ],
        maxTokens: 150,
      };
    }

    case 'journal': {
      const text = clip(body.text, 5000);
      if (!text.trim()) return null;
      return {
        messages: [
          {
            role: 'system',
            content: `You are a compassionate student wellness counselor analyzing journal entries. Provide supportive, encouraging insights that help students understand their emotions and improve their wellbeing. ${CRISIS_GUIDANCE}`,
          },
          {
            role: 'user',
            content: `Analyze this student's journal entry and provide supportive insights:

"${text}"

Please respond in this exact format:
MOOD: [Brief 1-2 sentence mood summary]
INSIGHT: [One sentence productivity/wellness insight]
RECOMMENDATIONS: [2-3 supportive recommendations, each on a new line]

Keep the tone encouraging and supportive. Focus on student wellness and mental health.`,
          },
        ],
        maxTokens: 500,
      };
    }

    default:
      return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return json({ error: 'AI is not configured on the server.' }, 503);

  let userId: string | null = null;
  try {
    userId = await getSignedInUserId(request.headers.get('authorization'));
  } catch (error) {
    console.error('Could not verify the user with Supabase', error);
    return json({ error: 'Could not verify your session right now. Please try again.' }, 503);
  }
  if (!userId) {
    return json({ error: 'Please sign in to use Counsy AI.' }, 401);
  }
  if (isRateLimited(userId)) {
    return json({ error: "You're sending messages very quickly. Take a breath and try again in a minute." }, 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request body.' }, 400);
  }

  const built = buildMessages(body);
  if (!built) return json({ error: 'Invalid request.' }, 400);

  try {
    for (const model of MODELS) {
      const groqRes = await fetch(GROQ_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: built.messages,
          temperature: 0.7,
          max_tokens: built.maxTokens,
          ...modelOptions(model),
        }),
        signal: AbortSignal.timeout(25_000),
      });

      if (!groqRes.ok) {
        const detail = await groqRes.text();
        console.error('Groq error', model, groqRes.status, detail);
        // Model retired or unavailable to this key: try the next one
        if (groqRes.status === 404 || detail.includes('model_not_found') || detail.includes('model_decommissioned')) continue;
        return json({ error: 'The AI service is unavailable right now.' }, 502);
      }

      const data: any = await groqRes.json();
      const text: string | undefined = data?.choices?.[0]?.message?.content?.trim();
      if (!text) {
        console.error('Empty AI response', model, data?.choices?.[0]?.finish_reason);
        continue;
      }
      return json({ text });
    }
    return json({ error: 'No AI model is available right now.' }, 502);
  } catch (error) {
    console.error('AI request failed', error);
    return json({ error: 'The AI service is unavailable right now.' }, 502);
  }
}
