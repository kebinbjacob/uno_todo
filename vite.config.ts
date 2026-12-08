import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

function adminCopilotDevPlugin(): Plugin {
  return {
    name: 'admin-copilot-dev',
    configureServer(server) {
      try {
        (process as unknown as { loadEnvFile?: () => void }).loadEnvFile?.();
      } catch {
        // .env not present or already loaded
      }

      server.middlewares.use('/api/admin/copilot', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        const isConfirm = req.url?.startsWith('/confirm');
        const isChat = req.url?.startsWith('/chat');
        if (!isConfirm && !isChat) return next();
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const rawBody = Buffer.concat(chunks).toString('utf-8');
          const parsedBody = rawBody ? JSON.parse(rawBody) : {};

          const mod = await server.ssrLoadModule('/src/server/adminCopilot.ts');
          const handler = isConfirm ? mod.handleAdminCopilotConfirm : mod.handleAdminCopilotChat;
          const expressLikeReq = Object.assign(req, { body: parsedBody });
          const expressLikeRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return expressLikeRes;
            },
            json(payload: unknown) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
              return expressLikeRes;
            },
          });

          await handler(expressLikeReq, expressLikeRes);
        } catch (err) {
          console.error('[admin-copilot-dev] Error:', err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Internal server error' }));
          }
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), adminCopilotDevPlugin()],
  server: {
    host: true,
    port: 5175,
    strictPort: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // @ts-expect-error vitest config
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
