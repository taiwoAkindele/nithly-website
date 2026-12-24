import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { paths, render, redirects, siteOrigin, indexable } from '../.render/render.js';

const template = await readFile('dist/index.html', 'utf8');
if (!template.includes('<!--metadata-->') || !template.includes('<!--content-->')) {
  throw new Error('The HTML template is missing its render markers.');
}
const config = JSON.parse(await readFile('vercel.json', 'utf8'));
for (const [source, destination] of Object.entries(redirects)) {
  if (
    !config.redirects.some((entry) => entry.source === source && entry.destination === destination)
  ) {
    throw new Error('Update the redirect for ' + source);
  }
}
if (
  indexable &&
  config.headers.some((set) => set.headers.some((header) => header.key === 'X-Robots-Tag'))
) {
  throw new Error('Review the host indexing policy before enabling indexing.');
}
for (const path of [...paths, '/404', '/500']) {
  const file = 'dist' + path + (path.endsWith('/') ? 'index.html' : '.html');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, render(template, path));
}
if (indexable) {
  const urls = paths
    .filter((path) => !path.startsWith('/legal/'))
    .map((path) => '<url><loc>' + siteOrigin + path + '</loc></url>');
  await writeFile(
    'dist/sitemap.xml',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join('') + '</urlset>',
  );
  await writeFile(
    'dist/robots.txt',
    'User-agent: *\nAllow: /\nSitemap: ' + siteOrigin + '/sitemap.xml\n',
  );
}
console.log('Prerendered ' + paths.length + ' pages and two error pages.');
