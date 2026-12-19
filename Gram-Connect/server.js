// Express server: server-side renders the React app and proxies /api to the FastAPI backend.
//   dev:   node server.js          (Vite in middleware mode, HMR)
//   prod:  npm run build && npm start
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

const root = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 5173;
const API_URL = process.env.API_URL || 'http://localhost:8000';

const app = express();
app.disable('x-powered-by');

// Browser calls /api/* on this origin -> forwarded to FastAPI (no CORS needed).
app.use(createProxyMiddleware({ target: API_URL, changeOrigin: true, pathFilter: '/api' }));

let vite;
if (isProd) {
  app.use(express.static(path.join(root, 'dist/client'), { index: false }));
} else {
  const { createServer } = await import('vite');
  vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom' });
  app.use(vite.middlewares);
}

const prodTemplate = isProd ? await fs.readFile(path.join(root, 'dist/client/index.html'), 'utf-8') : '';
const prodRender = isProd
  ? (await import(pathToFileURL(path.join(root, 'dist/server/entry-server.js')).href)).render
  : null;

/** Fetch whatever data the requested page needs so it is rendered with real content. */
async function preload(pathname) {
  if (pathname === '/status') {
    try {
      const res = await fetch(`${API_URL}/api/complaints`);
      if (res.ok) return { complaints: (await res.json()).complaints || [] };
    } catch (err) {
      console.warn('[ssr] could not preload complaints:', err.message);
    }
  }
  return {};
}

function languageFrom(req) {
  const m = /(?:^|;\s*)gc_lang=(en|kn)/.exec(req.headers.cookie || '');
  return m ? m[1] : 'en';
}

app.use(async (req, res, next) => {
  if (req.method !== 'GET') return next();
  const url = req.originalUrl;
  try {
    const { pathname } = new URL(url, 'http://x');
    const initialData = { ...(await preload(pathname)), lang: languageFrom(req) };

    let template, render;
    if (isProd) {
      template = prodTemplate;
      render = prodRender;
    } else {
      template = await vite.transformIndexHtml(url, await fs.readFile(path.join(root, 'index.html'), 'utf-8'));
      render = (await vite.ssrLoadModule('/src/entry-server.jsx')).render;
    }

    const appHtml = render(url, initialData);
    const state = JSON.stringify(initialData).replace(/</g, '\\u003c');
    const html = template
      .replace('<html lang="en">', () => `<html lang="${initialData.lang}">`)
      .replace('<!--app-state-->', () => `<script>window.__INITIAL_DATA__=${state}</script>`)
      .replace('<!--app-html-->', () => appHtml);
    res.status(200).set('Content-Type', 'text/html').end(html);
  } catch (err) {
    vite?.ssrFixStacktrace(err);
    next(err);
  }
});

app.listen(port, () => console.log(`GramConnect ${isProd ? 'production' : 'dev'} server: http://localhost:${port}  (API -> ${API_URL})`));
