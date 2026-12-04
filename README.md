<div align="center">

<img src="docs/screenshots/welcome.png" alt="Counsy landing page" width="100%" />

# 🌿 Counsy

### Your calm, private wellness companion, made for students

*For the nights you feel overwhelmed, we're here.*

[![Live demo](https://img.shields.io/badge/Live%20demo-Open%20Counsy-14b8a6?style=for-the-badge&logo=vercel&logoColor=white)](https://counsy-your-mental-wellness-compani.vercel.app/)

![React](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Groq](https://img.shields.io/badge/AI-Groq-F55036?style=flat-square)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

[Features](#-features) · [Screenshots](#-screenshots) · [Getting started](#-getting-started) · [Deploy](#-deploy-to-vercel) · [Tech stack](#-tech-stack)

</div>

---

## 💡 About

Counsy is a student-first mental wellness app. Exam prep, deadlines and being away from home can get heavy, and many students go through it alone. Counsy gives you one quiet place to **check in with your mood, journal your thoughts, focus better and talk things through** with a supportive AI counselor, any time of day.

> [!IMPORTANT]
> Counsy is a self-care companion, **not a replacement for professional help.** If you are in crisis in India, call **Tele-MANAS on 14416** (free, 24/7) or **112** in an emergency. The app shows these helplines everywhere, and the AI points to them automatically when someone may be at risk.

## ✨ Features

| | Feature | What it does |
|---|---|---|
| 💬 | **Counsy AI counselor** | A warm, judgement-free chat that remembers the conversation, with suggested conversation starters and voice input |
| 📔 | **Private journal** | Write freely, tag entries and pick a mood. Get a gentle AI reflection on each entry, and lock private entries behind your password |
| 😊 | **Daily mood check-in** | Log how you feel in one tap and get a short supportive tip |
| 📈 | **Mood insights** | A 7-day mood chart, your top mood and your overall mood mix |
| 🔥 | **Streaks & achievements** | Journaling, check-in and focus streaks, with badges to unlock |
| ⏱️ | **Focus timer** | A 25/5 Pomodoro-style timer that counts toward your focus streak |
| 🆘 | **Crisis support** | One-tap helplines on every screen. Risky messages show help right away |
| 🌗 | **Light & dark mode** | Follows your system or your choice |
| 🖥️📱 | **Desktop & mobile** | A sidebar layout on desktop and an app-like bottom bar on phones |
| 🔐 | **Secure by design** | Supabase auth with row-level security. The AI key stays on the server, never in the browser |

## 📸 Screenshots

### Desktop

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.png" alt="Home dashboard" /><p align="center"><b>Home</b>: daily check-in, week at a glance, quick actions</p></td>
    <td width="50%"><img src="docs/screenshots/counselor.png" alt="AI counselor chat" /><p align="center"><b>Counsy AI</b>: a supportive chat that remembers context</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/journal.png" alt="Journal" /><p align="center"><b>Journal</b>: write, tag, lock, and get AI reflections</p></td>
    <td width="50%"><img src="docs/screenshots/insights.png" alt="Insights" /><p align="center"><b>Insights</b>: mood trends and mood mix</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/streaks.png" alt="Streaks" /><p align="center"><b>Streaks</b>: progress rings and achievements</p></td>
    <td width="50%"><img src="docs/screenshots/focus.png" alt="Focus timer" /><p align="center"><b>Focus</b>: Pomodoro timer with tips</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/auth.png" alt="Sign in" /><p align="center"><b>Sign in</b>: split-screen login and sign-up</p></td>
    <td width="50%"><img src="docs/screenshots/home-dark.png" alt="Dark mode" /><p align="center"><b>Dark mode</b>: easy on the eyes at night</p></td>
  </tr>
</table>

### Mobile

<p align="center">
  <img src="docs/screenshots/mobile-home.png" alt="Mobile home" width="23%" />
  &nbsp;
  <img src="docs/screenshots/mobile-counselor.png" alt="Mobile counselor" width="23%" />
  &nbsp;
  <img src="docs/screenshots/mobile-journal.png" alt="Mobile journal" width="23%" />
  &nbsp;
  <img src="docs/screenshots/mobile-streaks-dark.png" alt="Mobile streaks in dark mode" width="23%" />
</p>

<sub>Screenshots use a made-up demo profile.</sub>

## 🚀 Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- A free [Supabase](https://supabase.com/) project (auth + database)
- A free [Groq](https://console.groq.com/) API key (powers Counsy AI)

### 1. Clone and install

```bash
git clone https://github.com/kaushik360/Counsy-Your-mental-wellness-companion.git
cd Counsy-Your-mental-wellness-companion
npm install
```

### 2. Set up the database

In your Supabase dashboard, open **SQL Editor**, paste in [`supabase-setup.sql`](supabase-setup.sql) and run it. This creates the `profiles`, `mood_entries`, `journal_entries`, `chat_messages` and `streaks` tables with row-level security, so each user can only ever see their own data.

Then go to **Authentication → URL Configuration** and add your site URL (for example `http://localhost:5173` and your Vercel URL) to the redirect URLs.

### 3. Add your environment variables

Copy `.env.example` to `.env` and fill it in:

```env
# Supabase → Project Settings → API
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key

# Groq → API Keys (server-side only, never sent to the browser)
GROQ_API_KEY=your-groq-key

# Optional: try a different Groq model first
# GROQ_MODEL=openai/gpt-oss-20b
```

> [!NOTE]
> Never commit `.env`; it's already in `.gitignore`. Only `VITE_`-prefixed values reach the browser, and the Supabase anon key is safe there because row-level security protects the data.

### 4. Run it

```bash
npm run dev
```

Open **http://localhost:5173**. The AI endpoint (`/api/ai`) runs inside the Vite dev server, so the counselor works locally too.

## ☁️ Deploy to Vercel

1. Import this repository into [Vercel](https://vercel.com/new). The framework (Vite) is detected automatically.
2. Under **Settings → Environment Variables**, add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `GROQ_API_KEY`.
3. Deploy. `api/ai.ts` runs as a serverless function, and the rest is a static site.

> [!TIP]
> `VITE_` variables are baked in at build time, so **redeploy** after changing them.

## 🛠 Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite 5, React Router (hash routing) |
| Styling | Tailwind CSS 3, Inter + Plus Jakarta Sans, Lucide icons |
| Charts | Recharts |
| Auth & data | Supabase (Postgres + row-level security) |
| AI | Groq (OpenAI-compatible API) behind a signed-in-only serverless function, with automatic model fallback |
| Hosting | Vercel |

## 🗂 Project structure

```
counsy/
├── api/ai.ts              # Serverless AI endpoint (checks the Supabase session, calls Groq)
├── components/            # Layout, navigation, crisis support, auth shell, logo
├── context/               # Auth and theme providers
├── pages/                 # Welcome, Auth, Home, Journal, Counselor, Insights, Streaks, Focus, Profile…
├── services/              # Supabase client, auth, database and AI helpers
├── utils/                 # Local-date helpers
├── docs/screenshots/      # Images used in this README
└── supabase-setup.sql     # Database schema + security policies
```

## 🔒 Privacy & safety

- Every table uses **row-level security**: users can only read and write their own rows.
- **Locked journal entries** stay hidden until you re-enter your password.
- The **Groq API key never reaches the browser**; AI requests go through `/api/ai`, which only accepts signed-in users and fixed prompt types.
- The AI is instructed to respond to signs of crisis with warmth and point to **Tele-MANAS (14416)** and **112**, and the app shows those helplines immediately as well.

## 🤝 Contributing

Ideas, bug reports and pull requests are welcome. Open an issue to talk about what you'd like to change.

<div align="center">

---

Made with 💚 for every student having a hard day.

**If Counsy helped you, consider giving it a ⭐**

</div>
