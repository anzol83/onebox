import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleAiRequest, MAX_BODY_BYTES, PUBLIC_MESSAGES, statusResponse } from './api/_lib/ai.ts';
import { brand } from './src/config/brand.ts';
import securityHeaders from './security-headers.json' with { type: 'json' };

/** Serves /api/ai during `npm run dev` using the same handler as the production function. */
function devAiApi(env: Record<string, string>): Plugin {
  return {
    name: 'dev-ai-api',
    configureServer(server) {
      server.middlewares.use('/api/ai', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        const send = (status: number, body: unknown) => {
          res.statusCode = status;
          res.end(JSON.stringify(body));
        };
        if (req.method === 'GET') {
          const r = statusResponse(env);
          return send(r.status, r.body);
        }
        if (req.method !== 'POST') return send(405, { error: PUBLIC_MESSAGES.badRequest, code: 'BAD_REQUEST' });
        if (!(req.headers['content-type'] ?? '').includes('application/json')) return send(415, { error: PUBLIC_MESSAGES.badRequest, code: 'BAD_REQUEST' });
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > MAX_BODY_BYTES) return send(413, { error: PUBLIC_MESSAGES.badRequest, code: 'TOO_LARGE' });
        }
        let body: unknown;
        try {
          body = JSON.parse(raw);
        } catch {
          return send(400, { error: PUBLIC_MESSAGES.badRequest, code: 'BAD_REQUEST' });
        }
        const result = await handleAiRequest(body, env, req.socket.remoteAddress ?? 'dev');
        send(result.status, result.body);
      });
    },
  };
}

/** Fills brand placeholders in index.html from src/config/brand.ts. */
function brandHtml(): Plugin {
  const values: Record<string, string> = {
    BRAND_TITLE: `${brand.name} — ${brand.tagline}`,
    BRAND_NAME: brand.name,
    BRAND_DESCRIPTION: brand.description,
    BRAND_STORAGE_KEY: brand.storageKey,
    BRAND_BG_LIGHT: brand.colors.paper,
    BRAND_BG_DARK: brand.colors.darkBg,
  };
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return {
    name: 'brand-html',
    transformIndexHtml: (html) => html.replace(/%(BRAND_[A-Z_]+)%/g, (m, key: string) => (key in values ? esc(values[key]) : m)),
  };
}

export default defineConfig(({ mode }) => {
  // All env vars (not only VITE_) are loaded for the dev API. They are never injected into client code.
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') } as Record<string, string>;
  return {
    plugins: [react(), tailwindcss(), brandHtml(), devAiApi(env)],
    // Pre-bundle lazily imported tool libraries so the dev server doesn't reload mid-session.
    optimizeDeps: { include: ['diff', 'pdf-lib', 'jszip', 'qrcode', 'browser-image-compression', 'pdfjs-dist'] },
    // `vite preview` uses the same security headers as production (vercel.json) so CSP issues surface locally.
    preview: { headers: securityHeaders },
    build: { chunkSizeWarningLimit: 1500 },
  };
});
