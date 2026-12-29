import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { paths } from '../.render/render.js';

// Reuse the dashboard's pinned browser test tools, outside the website build.
const require = createRequire(new URL('../../nithly-web/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const site = 'http://127.0.0.1:4193';
const widths = [320, 375, 390, 768, 1024, 1440, 1920];
const results = [];
const problems = [];
const browser = await chromium.launch({
  executablePath: process.env.NITHLY_BROWSER_PATH,
  args: ['--disable-background-networking'],
});
const screenshots = 'evidence/screenshots';
mkdirSync(screenshots, { recursive: true });

const check = async (page, path, width) => {
  await page.setViewportSize({ width, height: 900 });
  const result = await page.goto(site + path);
  await page.evaluate(() => document.fonts.ready);
  const layout = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    heading: document.querySelectorAll('h1').length,
    animations: document.getAnimations().length,
    broken: [...document.images].filter((img) => img.complete && !img.naturalWidth).length,
    menuRows: document.querySelector('.bar').offsetHeight,
  }));
  if (
    layout.overflow > 0 ||
    layout.heading !== 1 ||
    layout.animations ||
    layout.broken ||
    layout.menuRows > 100 ||
    result.status() !== (path === '/missing' ? 404 : path === '/500' ? 500 : 200)
  )
    problems.push({ path, width, layout, status: result.status() });
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const violations = axe.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }));
  if (violations.length) problems.push({ path, width, violations });
  results.push({
    path,
    width,
    violations,
    overflow: layout.overflow,
    incomplete: axe.incomplete.map((v) => v.id),
  });
  if (width === 390 || width === 1440) {
    const slug = path.replaceAll('/', '-').replace(/^-|-$/g, '') || 'home';
    await page.evaluate(async () => {
      for (const image of document.images) image.loading = 'eager';
      await Promise.all([...document.images].map((image) => image.decode()));
    });
    await page.screenshot({
      path: screenshots + '/' + slug + '-' + width + '.png',
      fullPage: true,
    });
  }
};

const navigation = async (page) => {
  await page.goto(site + '/');
  await page.locator('summary').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').textContent(), 'Products overview');
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('summary').evaluate((el) => el.matches(':focus')));
  await page.locator('summary').click();
  await page.locator('h1').click();
  assert.equal(await page.locator('details').getAttribute('open'), null);
  await page.locator('summary').click();
  await Promise.all([
    page.waitForURL('**/products/forms'),
    page.locator('.dropdown a[href="/products/forms"]').click(),
  ]);
  assert.equal(new URL(page.url()).pathname, '/products/forms');
  await page.goBack();
  assert.equal(new URL(page.url()).pathname, '/');
  const touch = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await touch.goto(site + '/');
  await touch.locator('.menu-btn').tap();
  await touch.locator('summary').tap();
  await Promise.all([
    touch.waitForURL('**/products/websites'),
    touch.locator('.dropdown a[href="/products/websites"]').tap(),
  ]);
  assert.equal(new URL(touch.url()).pathname, '/products/websites');
  await touch.locator('.menu-btn').tap();
  await touch.keyboard.press('Escape');
  assert.equal(await touch.locator('.menu-btn').getAttribute('aria-expanded'), 'false');
  assert.ok(await touch.locator('.menu-btn').evaluate((el) => el.matches(':focus')));
  await touch.close();
};

const exerciseForm = async (page, path) => {
  // The browser harness intercepts readiness and failures locally. It never returns success.
  const posts = [];
  await page.route('**/api/forms' + path, async (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ json: { ready: true, test: false, staging: true } });
    }
    posts.push(route.request().headers()['idempotency-key']);
    await new Promise((resolve) => setTimeout(resolve, 150));
    await route.fulfill({ status: 502, json: {} });
  });
  await page.goto(site + path);
  const button = page.locator('form button');
  await page.waitForFunction(() => !document.querySelector('form button').disabled);
  assert.equal(await page.locator('form .draft-banner').count(), 0);
  await button.click();
  assert.ok(await page.locator('#errors').evaluate((el) => el.matches(':focus')));
  await page.locator('#name').fill('Adé Test');
  await page.locator('#email').fill('ada@example.test');
  await page.locator('#company').fill('Studio');
  if (path === '/contact') await page.locator('#message').fill('Test enquiry');
  await button.dblclick({ force: true });
  await page.locator('#status').filter({ hasText: 'couldn’t confirm' }).waitFor();
  assert.equal(posts.length, 1);
  assert.equal(await page.locator('#name').inputValue(), 'Adé Test');
  await button.click();
  await page.locator('#status').filter({ hasText: 'couldn’t confirm' }).waitFor();
  assert.equal(posts.length, 2);
  assert.equal(posts[0], posts[1]);
  assert.equal(await page.locator('#receipt').isVisible(), false);
  await page.unroute('**/api/forms' + path);
};

try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', (error) => problems.push({ error: error.message }));
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) problems.push({ csp: message.text() });
  });
  for (const path of process.argv.includes('--quick') ? [] : [...paths, '/missing', '/500']) {
    for (const width of widths) await check(page, path, width);
    console.log('Checked', path);
  }
  if (process.argv.includes('--quick')) console.log('Quick interaction checks');
  await navigation(page);
  const zoom = await browser.newPage({
    viewport: { width: 640, height: 900 },
    reducedMotion: 'reduce',
  });
  for (const path of ['/', '/products/forms', '/contact', '/book-a-demo', '/docs']) {
    await zoom.goto(site + path);
    const reflow = await zoom.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
      return document.documentElement.scrollWidth - innerWidth;
    });
    if (reflow > 0) problems.push({ path, zoomOverflow: reflow });
  }
  await zoom.close();
  for (const path of ['/contact', '/book-a-demo']) await exerciseForm(page, path);
  const staticPage = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  await staticPage.goto(site + '/');
  assert.ok(await staticPage.locator('h1').isVisible());
  await staticPage.locator('summary').click();
  await Promise.all([
    staticPage.waitForURL('**/products/forms'),
    staticPage.locator('.dropdown a[href="/products/forms"]').click(),
  ]);
  assert.ok(await staticPage.locator('h1').isVisible());
  const normal = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await normal.goto(site + '/');
  await normal.locator('.hero').waitFor();
  assert.ok(await normal.evaluate(() => document.getAnimations().length > 0));
  await normal.waitForTimeout(2000);
  assert.equal(await normal.evaluate(() => document.getAnimations().length), 0);
  await normal.screenshot({ path: screenshots + '/home-motion-1440.png' });
  await normal.emulateMedia({ forcedColors: 'active' });
  await normal.locator('summary').focus();
  assert.equal(
    await normal.locator('summary').evaluate((el) => getComputedStyle(el).outlineStyle),
    'solid',
  );
  await normal.screenshot({ path: screenshots + '/home-forced-colours.png' });
  console.log('Navigation, touch, focus, reduced motion, no-JS and form failure checks passed.');
} finally {
  if (!process.argv.includes('--quick'))
    writeFileSync(
      'evidence/browser.json',
      JSON.stringify({ browser: browser.version(), results, problems }, null, 2),
    );
  await browser.close();
}
console.log('Page/width combinations:', results.length, 'Problems:', problems.length);
assert.deepEqual(problems, []);
