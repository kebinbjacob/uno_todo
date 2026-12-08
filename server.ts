import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import type { ViteDevServer } from 'vite';
import { handleAdminCopilotChat, handleAdminCopilotConfirm } from './src/server/adminCopilot.js';

try {
  (process as unknown as { loadEnvFile?: () => void }).loadEnvFile?.();
} catch {
  // .env not present or already loaded by host
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 5175;

async function createServer() {
  const app = express();
  app.use(express.json());
  app.post('/api/admin/copilot/chat', handleAdminCopilotChat);
  app.post('/api/admin/copilot/confirm', handleAdminCopilotConfirm);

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

  app.get('/robots.txt', (_req: Request, res: Response) => {
    const robots = [
      'User-agent: *',
      'Allow: /',
      '',
      'User-agent: GPTBot',
      'Allow: /',
      '',
      'User-agent: ClaudeBot',
      'Allow: /',
      '',
      'User-agent: PerplexityBot',
      'Allow: /',
      '',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      '',
      'User-agent: Google-Extended',
      'Allow: /',
      '',
      'Sitemap: https://unotodo.in/sitemap.xml',
    ].join('\n');
    res.status(200).type('text/plain').send(robots);
  });

  app.get('/sitemap.xml', async (_req: Request, res: Response) => {
    const baseUrl = 'https://unotodo.in';
    const staticRoutes = ['/', '/shop', '/categories', '/about', '/hamper-builder', '/contact', '/track-order'];
    const dynamicUrls: Array<{ loc: string; lastmod?: string }> = [];

    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseKey) {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(supabaseUrl, supabaseKey);

        const [{ data: categories }, { data: products }] = await Promise.all([
          supabase.from('categories').select('slug, updated_at').eq('is_active', true),
          supabase.from('products').select('slug, updated_at').eq('is_active', true),
        ]);

        if (categories) {
          for (const cat of categories) {
            if (cat.slug) {
              dynamicUrls.push({
                loc: `${baseUrl}/category/${cat.slug}`,
                lastmod: cat.updated_at ? new Date(cat.updated_at).toISOString().split('T')[0] : undefined,
              });
            }
          }
        }

        if (products) {
          for (const prod of products) {
            if (prod.slug) {
              dynamicUrls.push({
                loc: `${baseUrl}/product/${prod.slug}`,
                lastmod: prod.updated_at ? new Date(prod.updated_at).toISOString().split('T')[0] : undefined,
              });
            }
          }
        }
      } catch (err) {
        console.error('[Sitemap] Failed to fetch dynamic routes from Supabase:', err);
      }
    }

    const allEntries = [
      ...staticRoutes.map((route) => ({ loc: `${baseUrl}${route}` })),
      ...dynamicUrls,
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allEntries
  .map(
    (entry) => `  <url>
    <loc>${entry.loc}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ''}
  </url>`
  )
  .join('\n')}
</urlset>`;

    res.status(200).type('application/xml').send(xml);
  });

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
