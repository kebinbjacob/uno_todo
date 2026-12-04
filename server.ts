import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import type { ViteDevServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 5175;

async function createServer() {
  const app = express();

  let vite: ViteDevServer | undefined;
  let templateHtml = '';
  let renderFn: (url: string, dehydratedState?: unknown) => Promise<{ html: string; head?: string }> | { html: string; head?: string };

  app.use((req: Request, res: Response, next) => {
    const host = req.headers.host || '';
    if (host.startsWith('www.')) {
      const targetHost = host.replace(/^www\./i, '');
      return res.redirect(301, `https://${targetHost}${req.originalUrl}`);
    }
    next();
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  } else {
    templateHtml = fs.readFileSync(path.resolve(__dirname, 'dist/client/index.html'), 'utf-8');
    app.use(express.static(path.resolve(__dirname, 'dist/client'), { index: false }));
    const serverEntry = await import(path.resolve(__dirname, 'dist/server/entry-server.js'));
    renderFn = serverEntry.render;
  }

  app.use('*', async (req: Request, res: Response) => {
    const url = req.originalUrl;

    try {
      let template = templateHtml;
      if (!isProduction && vite) {
        template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        const mod = await vite.ssrLoadModule('/src/entry-server.tsx');
        renderFn = mod.render;
      }

      const { html: appHtml, head = '' } = await renderFn(url);

      const finalHtml = template
        .replace('<!--app-head-->', head)
        .replace('<!--app-html-->', appHtml)
        .replace('<!--app-state-->', '');

      res.status(200).set({ 'Content-Type': 'text/html' }).end(finalHtml);
    } catch (err) {
      if (!isProduction && vite && err instanceof Error) {
        vite.ssrFixStacktrace(err);
      }
      console.error('[SSR Error]', err);
      res.status(500).end(err instanceof Error ? err.message : 'Internal Server Error');
    }
  });

  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

createServer();
