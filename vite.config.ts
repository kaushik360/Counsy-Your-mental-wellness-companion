import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env so the local /api/ai endpoint can read GROQ_API_KEY and the Supabase settings.
// (Only VITE_-prefixed variables ever reach the browser; GROQ_API_KEY stays server-side.)
dotenv.config();

/**
 * In local development, serve the Vercel function in api/ai.ts at /api/ai so the
 * AI features work with `npm run dev`. On Vercel the same file runs as a real function.
 */
const localApi = (): Plugin => ({
  name: 'counsy-local-api',
  configureServer(server) {
    server.middlewares.use('/api/ai', async (req, res) => {
      try {
        const { POST } = await server.ssrLoadModule('/api/ai.ts');
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);

        const headers = new Headers();
        for (const [key, value] of Object.entries(req.headers)) {
          if (typeof value === 'string') headers.set(key, value);
        }

        const request = new Request(`http://localhost/api/ai`, {
          method: req.method,
          headers,
          body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
        });

        const response: Response =
          req.method === 'POST'
            ? await POST(request)
            : new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });

        res.statusCode = response.status;
        response.headers.forEach((value, key) => res.setHeader(key, value));
        res.end(Buffer.from(await response.arrayBuffer()));
      } catch (error) {
        console.error('[local api] /api/ai failed:', error);
        res.statusCode = 500;
        res.end(JSON.stringify({ error: 'Local API error' }));
      }
    });
  },
});

export default defineConfig({
  plugins: [react(), localApi()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
});
