import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { paths, redirects, siteOrigin, indexable } from '../.render/render.js';

const page = (path) =>
  readFileSync('dist' + path + (path.endsWith('/') ? 'index.html' : '.html'), 'utf8');

test('prerendered pages have distinct titles, descriptions, absolute metadata and one H1', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const path of paths) {
    const html = page(path);
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="(.*?)"/)[1]);
    assert.equal(html.match(/<h1[ >]/g).length, 1);
    assert.ok(html.includes('rel="canonical" href="' + siteOrigin + path + '"'));
    assert.ok(html.includes('property="og:image" content="' + siteOrigin + '/share.png"'));
    assert.ok(html.includes('name="twitter:card"'));
    const structured = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1],
    );
    assert.equal(structured['@graph'][0].name, 'Nithly');
    if (!indexable) assert.ok(html.includes('noindex, nofollow'));
    for (const [, target] of html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) {
      const [url, anchor] = target.split('#');
      if (url.endsWith('.webp')) assert.ok(existsSync('dist' + url));
      else {
        const destination = redirects[url] ?? url;
        assert.ok(paths.includes(destination), target);
        if (anchor) assert.ok(page(destination).includes('id="' + anchor + '"'), target);
      }
    }
  }
  assert.equal(titles.size, paths.length);
  assert.equal(descriptions.size, paths.length);
  assert.ok(page('/404').includes('Page not found'));
  assert.equal(existsSync('dist/sitemap.xml'), indexable);
  assert.equal(readFileSync('dist/share.png').readUInt32BE(16), 1200);
  assert.equal(readFileSync('dist/share.png').readUInt32BE(20), 630);
});

test('native forms have distinct routes and no embedded or private assets', () => {
  for (const path of ['/contact', '/book-a-demo']) {
    const html = page(path);
    assert.ok(html.includes('action="/api/forms' + path + '"'));
    assert.doesNotMatch(
      html,
      /<iframe|embed\.js|nk_(live|test)_|Authorization|fld_[a-zA-Z0-9_-]{16}/,
    );
    assert.ok(html.includes('method="post"'));
    assert.ok(html.includes('id="receipt" role="status" hidden'));
  }
});
