import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig, normalizePath } from 'vite';
import { jointSlugs, matchEntry, renderPage } from './templates/site.js';

const index = new URL('./index.html', import.meta.url);
const htmlId = path => normalizePath(fileURLToPath(new URL(path, import.meta.url)));

function jointPages() {
  const entries = new Set();
  return {
    name: 'joint-pages',
    async config(_, { command }) {
      if (command !== 'build') return;
      entries.clear();
      for (const slug of await jointSlugs()) entries.add(htmlId(`./joints/${slug}/index.html`));
      return { build: { rolldownOptions: { input: [htmlId('./index.html'), ...entries] } } };
    },
    // Virtual HTML inputs use their final paths so Vite emits real pages with correctly rebased assets.
    resolveId: { order: 'pre', handler: id => entries.has(id) ? id : null },
    load: id => entries.has(id) ? readFile(index, 'utf8') : null,
    transformIndexHtml: {
      order: 'pre',
      handler: (html, { path }) => renderPage(html, path),
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        try {
          const url = new URL(req.url, 'http://localhost');
          const { base } = server.config;
          if (!url.pathname.startsWith(base)) return next();
          const match = matchEntry(`/${url.pathname.slice(base.length)}`);
          if (!match) return next();
          const [, slug, suffix] = match;
          if (!(await jointSlugs()).includes(slug)) return next();
          if (!suffix) {
            res.writeHead(308, { Location: `${url.pathname}/${url.search}` });
            return res.end();
          }
          const html = await server.transformIndexHtml(`/joints/${slug}/index.html`, await readFile(index, 'utf8'));
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
          res.end(req.method === 'HEAD' ? undefined : html);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [jointPages()],
});
