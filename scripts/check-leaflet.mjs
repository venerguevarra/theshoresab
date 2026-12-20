import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const colorScheme of ['light', 'dark']) {
    for (const width of [1440, 390, 320]) {
      const page = await browser.newPage({ colorScheme, viewport: { width, height: 900 }, hasTouch: width < 600 });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error' && message.text().includes('Leaflet')) errors.push(message.text()); });
      await page.addInitScript(() => localStorage.setItem('shores-cookie-choice', 'accepted'));
      await page.goto(new URL('#/lots', process.env.SITE_URL ?? 'http://127.0.0.1:4173/').href, { waitUntil: 'domcontentloaded' });
      const section = page.getByRole('region', { name: 'Find your lot', exact: true });
      const map = page.getByRole('region', { name: 'Interactive site plan', exact: true });
      await page.waitForFunction(() => document.querySelector('[aria-label="Interactive site plan"]')?.getAttribute('aria-busy') === 'false');
      assert.equal(await map.locator('[data-leaflet-unit]').count(), 77);
      assert.equal(await map.getAttribute('data-labels'), 'visible');
      await section.scrollIntoViewIfNeeded();
      assert.equal(await map.locator('.leaflet-control-attribution a').count(), 0);
      const firstLot = map.locator('[data-leaflet-unit="1"]');
      await firstLot.press('ArrowRight');
      assert.equal(await map.locator('[data-leaflet-unit="2"]').evaluate((lot) => lot === document.activeElement), true);
      assert.equal(await firstLot.evaluate((lot) => getComputedStyle(lot).outlineStyle), 'none');
      const pointerLot = map.locator('[data-leaflet-unit="36"]');
      await pointerLot.click();
      assert.equal(await pointerLot.evaluate((lot) => getComputedStyle(lot).outlineStyle), 'none', 'Pointer selection has no square outline');
      await map.locator('.leaflet-popup-close-button').click();
      await section.getByRole('button', { name: 'Reset view' }).click();
      await page.mouse.move(0, 0);
      const frame = await map.boundingBox();
      for (const lot of await map.locator('[data-leaflet-unit]').all()) {
        const box = await lot.boundingBox();
        assert.ok(box.x >= frame.x && box.x + box.width <= frame.x + frame.width + 1, 'Phase 1A lots fit horizontally');
        assert.ok(box.y >= frame.y && box.y + box.height <= frame.y + frame.height + 1, 'Phase 1A lots fit vertically');
      }
      const reset = await section.getByRole('button', { name: 'Reset view' }).boundingBox();
      const finder = section.getByLabel('Find a unit', { exact: true });
      const finderBox = await finder.boundingBox();
      assert.ok(reset.x > finderBox.x, 'Reset stays on the right');
      await section.screenshot({ path: `screenshots/leaflet-${colorScheme}-${width}.png` });
      await finder.fill('36');
      await page.getByRole('option', { name: 'Unit 36', exact: true }).click();
      const details = page.getByRole('complementary', { name: 'Unit details' });
      await details.getByRole('heading', { name: 'Unit 36', exact: true }).waitFor();
      assert.equal(await map.locator('[data-leaflet-unit="36"]').evaluate((lot) => getComputedStyle(lot).outlineStyle), 'none');
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.leaflet-popup')).opacity === '1');
      assert.equal(await details.getByRole('link', { name: 'Ask about unit 36' }).getAttribute('href'), '#/contact?unit=36');
      await details.screenshot({ path: `screenshots/leaflet-popup-${colorScheme}-${width}.png` });
      await map.locator('.leaflet-popup-close-button').click();
      await details.waitFor({ state: 'hidden' });
      assert.equal(await map.locator('[data-leaflet-unit="36"]').getAttribute('aria-pressed'), 'false');
      await section.getByRole('button', { name: 'Reset view' }).click();
      assert.equal(await details.count(), 0);
      await map.locator('[data-leaflet-unit="5"]').press('Enter');
      await details.getByText('Sold', { exact: true }).waitFor();
      assert.equal(await details.getByRole('link').count(), 0);
      await section.getByRole('button', { name: 'Whole site', exact: true }).click();
      await section.getByRole('button', { name: 'Reset view' }).click();
      await section.getByRole('button', { name: 'Phase 1A', exact: true }).click();
      await finder.fill('36');
      await page.getByRole('option', { name: 'Unit 36', exact: true }).click();
      await details.getByRole('link', { name: 'Ask about unit 36' }).click();
      assert.equal(await page.getByLabel('Unit or phase of interest').inputValue(), 'Phase 1A, Unit 36');
      await page.goBack();
      await page.waitForFunction(() => document.querySelector('[aria-label="Interactive site plan"]')?.getAttribute('aria-busy') === 'false');
      assert.equal(await map.locator('[data-leaflet-unit]').count(), 77);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  const failurePage = await browser.newPage();
  await failurePage.route('**/assets/leaflet-src-*.js', (route) => route.abort());
  await failurePage.goto(new URL('#/lots', process.env.SITE_URL ?? 'http://127.0.0.1:4173/').href, { waitUntil: 'domcontentloaded' });
  await failurePage.getByRole('alert').getByRole('link', { name: 'contact us for lot details' }).waitFor();
  await failurePage.close();
  console.log('Leaflet: 77 lots, fitted Phase 1A, selection, sold status, reset placement, and responsive light/dark previews passed.');
} finally {
  await browser.close();
}
