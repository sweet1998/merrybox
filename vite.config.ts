import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { generateBlessingWithEnv, type BlessingRequestPayload } from './api/blessing';
import {
  createShortCardWithEnv,
  extractIdFromRequest,
  getShortCardWithEnv,
  getStorageStatusWithEnv,
} from './api/cards';

async function readJsonBody(req: IncomingMessage, maxBytes = 750_000): Promise<unknown> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let exceeded = false;
    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        exceeded = true;
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (exceeded) {
        resolve(null);
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as unknown) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function localApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'local-merrybox-api',
    configureServer(server) {
      server.middlewares.use('/api/blessing', async (req: IncomingMessage, res: ServerResponse) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Method Not Allowed' }));
          return;
        }
        const payload = (await readJsonBody(req)) as BlessingRequestPayload;
        const mergedEnv: Record<string, string | undefined> = { ...process.env, ...env };
        const result = await generateBlessingWithEnv(payload ?? {}, mergedEnv);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(result));
      });

      server.middlewares.use('/api/cards', async (req: IncomingMessage, res: ServerResponse) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        const mergedEnv: Record<string, string | undefined> = { ...process.env, ...env };

        if (req.method === 'POST') {
          const body = await readJsonBody(req, 750_000);
          const result = await createShortCardWithEnv(body, mergedEnv);
          if (!result.ok) {
            res.statusCode = result.status;
            res.end(JSON.stringify({ error: result.error }));
            return;
          }
          res.statusCode = 201;
          res.end(JSON.stringify({ id: result.id }));
          return;
        }

        if (req.method === 'GET') {
          const parsedUrl = new URL(req.url || '/', 'http://localhost');
          if (parsedUrl.searchParams.get('health') === '1') {
            res.statusCode = 200;
            res.end(JSON.stringify(getStorageStatusWithEnv(mergedEnv)));
            return;
          }
          const id = extractIdFromRequest({ method: req.method, url: req.url });
          const card = await getShortCardWithEnv(id, mergedEnv);
          if (!card) {
            res.statusCode = 404;
            res.end(JSON.stringify({ error: 'Not Found' }));
            return;
          }
          res.statusCode = 200;
          res.end(
            JSON.stringify({
              payload: card.payload,
              customArtworkUrl: card.customArtworkUrl ?? null,
            })
          );
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), localApiPlugin(env)],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
            postprocessing: ['postprocessing'],
            gsap: ['gsap'],
            motion: ['motion'],
          },
        },
      },
    },
    server: {
      host: true,
      allowedHosts: true,
    },
  };
});
