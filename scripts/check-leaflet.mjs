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
      await page.waitForFunction(() => {
        const host = document.querySelector('[aria-label="Interactive site plan"]');
        const popup = host.querySelector('.leaflet-popup');
        const frame = host.getBoundingClientRect();
        const box = popup.getBoundingClientRect();
        return box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1 && box.left >= frame.left && box.right <= frame.right;
      });
      const priceReadability = await details.evaluate((element) => {
        const popup = element.closest('.leaflet-popup-content');
        const background = getComputedStyle(element.closest('.leaflet-popup-content-wrapper')).backgroundColor;
        const luminance = (color) => {
          const rgb = color.match(/[\d.]+/g).slice(0, 3).map(Number).map((value) => {
            const channel = value / 255;
            return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
          });
          return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
        };
        const bg = luminance(background);
        const ratios = [...element.querySelectorAll('p')].map((paragraph) => {
          const foreground = luminance(getComputedStyle(paragraph).color);
          return (Math.max(foreground, bg) + .05) / (Math.min(foreground, bg) + .05);
        });
        return { ratios, scrolls: popup.scrollHeight > popup.clientHeight + 1 || popup.scrollWidth > popup.clientWidth + 1 };
      });
      assert.ok(priceReadability.ratios.length >= 3);
      assert.ok(priceReadability.ratios.every((ratio) => ratio >= 4.5), 'Price and supporting text have readable contrast');
      assert.equal(priceReadability.scrolls, false, 'The full popup has no internal scrolling');
      assert.doesNotMatch(await details.innerText(), /2020|Dec(?:ember)?\.? 1/);
      const inquiryAction = details.getByRole('link', { name: 'Ask about unit 36' });
      for (const state of ['normal', 'hover', 'focus']) {
        if (state === 'hover') await inquiryAction.hover();
        if (state === 'focus') { await page.keyboard.press('Tab'); await inquiryAction.focus(); }
        const contrast = await inquiryAction.evaluate((element) => {
          const luminance = (color) => {
            const channels = color.match(/[\d.]+/g).slice(0, 3).map(Number).map((value) => {
              const channel = value / 255;
              return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
            });
            return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
          };
          const style = getComputedStyle(element);
          const text = luminance(style.color), background = luminance(style.backgroundColor);
          return (Math.max(text, background) + .05) / (Math.min(text, background) + .05);
        });
        assert.ok(contrast >= 4.5, `Inquiry text remains readable in ${state} state`);
      }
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
