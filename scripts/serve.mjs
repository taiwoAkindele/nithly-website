import { readFile } from 'node:fs/promises';
import { handleForm } from '../server/handler.ts';

const middleware = (server, preview) => async (req, res, next) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname.startsWith('/api/')) {
    const result = await handleForm(
      new Request('http://localhost' + pathname, { method: req.method }),
      {},
    );
    res.writeHead(result.status, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    });
    res.end(await result.text());
    return;
  }
  if (
    pathname.startsWith('/assets/') ||
    /\.[a-z0-9]+$/i.test(pathname) ||
    pathname.startsWith('/@') ||
    pathname.startsWith('/src/') ||
    pathname.startsWith('/node_modules/')
  )
    return next();
  try {
    const { render, paths, redirects } = preview
      ? await import('../.render/render.js')
      : await server.ssrLoadModule('/src/render.tsx');
    const path = pathname.replace(/\/$/, '') || '/';
    if (Object.hasOwn(redirects, path)) {
      res.writeHead(307, { Location: redirects[path] });
      res.end();
      return;
    }
    const route = paths.includes(path + '/') ? path + '/' : path;
    const exists = paths.includes(route);
    const file = exists
      ? route.endsWith('/')
        ? route + 'index.html'
        : route + '.html'
      : route === '/500'
        ? '/500.html'
        : '/404.html';
    if (preview) {
      const policy = JSON.parse(await readFile('vercel.json', 'utf8'));
      for (const { key, value } of policy.headers[0].headers) res.setHeader(key, value);
    }
    const html = preview
      ? await readFile('dist' + file, 'utf8')
      : render(
          await server.transformIndexHtml(pathname, await readFile('index.html', 'utf8')),
          route,
        );
    res.writeHead(exists ? 200 : route === '/500' ? 500 : 404, {
      'Content-Type': 'text/html; charset=utf-8',
    });
    res.end(html);
  } catch (error) {
    next(error);
  }
};

export const pages = () => ({
  name: 'nithly-pages',
  configureServer(server) {
    server.middlewares.use(middleware(server, false));
  },
  configurePreviewServer(server) {
    server.middlewares.use(middleware(server, true));
  },
});
