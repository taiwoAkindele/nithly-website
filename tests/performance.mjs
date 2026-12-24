import { createRequire } from 'node:module';
const require = createRequire(new URL('../../nithly-web/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const browser = await chromium.launch({
  executablePath: process.env.NITHLY_BROWSER_PATH,
  args: ['--disable-background-networking'],
});
import { writeFileSync } from 'node:fs';
const measurements = [];
try {
  for (const path of ['/', '/products/forms', '/book-a-demo']) {
    for (let i = 0; i < 3; i++) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        hasTouch: true,
        isMobile: true,
      });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 150,
        downloadThroughput: 200000,
        uploadThroughput: 93750,
      });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await page.addInitScript(() => {
        const data = (window.lab = { lcp: 0, cls: 0, interaction: 0 });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) data.lcp = e.startTime;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) if (!e.hadRecentInput) data.cls += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries())
            if (e.interactionId) data.interaction = Math.max(data.interaction, e.duration);
        }).observe({ type: 'event', durationThreshold: 16, buffered: true });
      });
      await page.goto('http://127.0.0.1:4193' + path);
      await page.waitForTimeout(1800);
      await page.locator('.menu-btn').tap();
      await page.locator('summary').tap();
      await page.waitForTimeout(280);
      const result = await page.evaluate(() => ({
        ...window.lab,
        js: performance
          .getEntriesByType('resource')
          .filter((x) => x.name.endsWith('.js'))
          .reduce((sum, x) => sum + x.encodedBodySize, 0),
      }));
      measurements.push({ path, ...result });
      console.log(path, result);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
writeFileSync('evidence/performance.json', JSON.stringify(measurements, null, 2));
