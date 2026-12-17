import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const colorScheme of ['light', 'dark']) {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const page = await browser.newPage({ colorScheme, viewport: { width, height } });
      page.on('pageerror', console.error);
      await page.goto('http://127.0.0.1:4173/');
      await page.getByRole('heading', { name: 'Make room for more lake days.' }).waitFor({ timeout: 3000 });
      await page.getByText('More of The Shores, coming soon.', { exact: true }).waitFor({ timeout: 3000 });
      assert.equal(await page.locator('footer p').first().textContent(), `© ${new Date().getFullYear()} Richland Developments AB LTD.`);
      await page.locator('footer').getByText('All rights reserved.', { exact: true }).waitFor({ timeout: 3000 });
      assert.equal(await page.locator('footer address').count(), 0);
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(await page.locator('main').evaluate((el) => {
        const style = getComputedStyle(el);
        return [style.backgroundColor, style.backgroundImage];
      }), ['rgb(255, 255, 255)', 'none']);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await page.screenshot({ path: `screenshots/${colorScheme}-${width}.png`, fullPage: true });
      await page.close();
    }
  }
} finally {
  await browser.close();
}
