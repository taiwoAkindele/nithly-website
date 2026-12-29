import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { paths, redirects, siteOrigin, indexable, analytics } from '../.render/render.js';
import { readTrackingCode } from '../src/tracking-code.ts';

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
      /<iframe|embed\.js|nk_(?:(?:live|test)_)?[a-zA-Z0-9_-]{43}|Authorization|fld_[a-zA-Z0-9_-]{16}/,
    );
    assert.ok(html.includes('method="post"'));
    assert.ok(html.includes('id="receipt" role="status" hidden'));
  }
});

const policy = () =>
  Object.fromEntries(
    JSON.parse(readFileSync('vercel.json', 'utf8'))
      .headers[0].headers.find(({ key }) => key === 'Content-Security-Policy')
      .value.split(';')
      .map((directive) => directive.trim().split(/\s+/))
      .map(([name, ...sources]) => [name, sources]),
  );

test('the tracking code is the dashboard’s, unchanged, or nothing', () => {
  const id = '3f2b8c1e-5d4a-4b6f-9e8d-7c6b5a4f3e2d';
  const code = (origin) =>
    '<script async src="' +
    origin +
    '/assets/analytics/v1.js" data-tracking-id="' +
    id +
    '"></script>';
  assert.equal(readTrackingCode(''), null);
  assert.equal(readTrackingCode(undefined), null);
  assert.deepEqual(readTrackingCode(code('https://forms.staging.nithly.com')), {
    snippet: code('https://forms.staging.nithly.com'),
    origin: 'https://forms.staging.nithly.com',
    trackingId: id,
  });
  assert.equal(
    readTrackingCode(code('http://forms.localhost:3001')).origin,
    'http://forms.localhost:3001',
  );
  for (const altered of [
    code('http://forms.example.test'),
    code('https://forms.example.test/x'),
    code('https://x"><script>alert(1)</script><x a="'),
    code('https://forms.example.test').replace('async ', ''),
    code('https://forms.example.test').replace('></script>', ' onload="x()"></script>'),
    '<script>nithly("init","' + id + '")</script>',
  ])
    assert.throws(() => readTrackingCode(altered), /tracking code/);
});

test('the security policy allows exactly the Nithly forms hosts for the tracker', () => {
  const { 'script-src': scripts, 'connect-src': connect } = policy();
  const hosts = ['https://forms.staging.nithly.com', 'https://forms.nithly.com'];
  assert.deepEqual(scripts, ["'self'", ...hosts]);
  assert.deepEqual(connect, ["'self'", ...hosts]);
  if (analytics) assert.ok(hosts.includes(analytics.origin));
});

test('with a tracking code, every page has it once, the banner and Privacy choices; without, none', () => {
  for (const path of [...paths, '/404']) {
    const html = page(path);
    const snippets = html.split('/assets/analytics/v1.js').length - 1;
    if (!analytics) {
      assert.equal(snippets, 0, path);
      assert.ok(!html.includes('data-consent'), path);
      continue;
    }
    assert.equal(snippets, 1, path);
    assert.ok(html.includes(analytics.snippet), path);
    assert.match(html, /<section class="consent"[^>]*data-consent[^>]*hidden/, path);
    assert.ok(html.includes('Privacy choices'), path);
  }
});
