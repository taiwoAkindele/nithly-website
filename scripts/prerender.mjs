import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { paths, render, redirects, siteOrigin, indexable, analytics } from '../.render/render.js';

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
if (analytics) {
  // The tracking code must belong to this deployment's Nithly environment, and the policy must let
  // it load and send. NITHLY_FORMS_API_ORIGIN is the same public host the forms are sent to.
  const directives = Object.fromEntries(
    config.headers[0].headers
      .find(({ key }) => key === 'Content-Security-Policy')
      .value.split(';')
      .map((directive) => directive.trim().split(/\s+/))
      .map(([name, ...sources]) => [name, sources]),
  );
  const allowed = ['script-src', 'connect-src'].every((name) =>
    directives[name]?.includes(analytics.origin),
  );
  if (!allowed && process.env.VERCEL) {
    throw new Error('Allow ' + analytics.origin + ' in script-src and connect-src in vercel.json.');
  }
  if (!allowed) console.warn('The security policy in vercel.json blocks ' + analytics.origin + '.');
  const forms = process.env.NITHLY_FORMS_API_ORIGIN;
  if (forms && forms !== analytics.origin) {
    throw new Error(
      'The tracking code is for another environment: its host must be ' + forms + '.',
    );
  }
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
