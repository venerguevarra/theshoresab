import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const colorScheme of ['light', 'dark']) {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const page = await browser.newPage({ colorScheme, viewport: { width, height } });
      page.on('pageerror', console.error);
      await page.goto('http://127.0.0.1:4173/');
      await page.getByRole('heading', { name: 'Under construction' }).waitFor({ timeout: 3000 });
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await page.screenshot({ path: `screenshots/${colorScheme}-${width}.png`, fullPage: true });
      await page.close();
    }
  }
} finally {
  await browser.close();
}
