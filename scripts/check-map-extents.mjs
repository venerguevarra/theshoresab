import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { planBounds } from '../src/SitePlan/plan-geometry.js';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const colorScheme of ['light', 'dark']) for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme, hasTouch: width < 600, reducedMotion: 'reduce' });
    await page.addInitScript(() => localStorage.setItem('shores-cookie-choice', 'accepted'));
    await page.goto(new URL('#/lots', process.env.SITE_URL ?? 'http://127.0.0.1:4173/').href, { waitUntil: 'domcontentloaded' });
    const map = page.getByRole('region', { name: 'Interactive site plan', exact: true });
    await page.waitForFunction(() => document.querySelector('[aria-label="Interactive site plan"]')?.getAttribute('aria-busy') === 'false');
    const state = () => map.evaluate((host) => {
      const svg = host.querySelector('svg[aria-hidden="true"][viewBox]');
      const matrix = svg.getScreenCTM().inverse();
      const box = host.getBoundingClientRect();
      const topLeft = new DOMPoint(box.left + 1, box.top + 1).matrixTransform(matrix);
      const bottomRight = new DOMPoint(box.right - 1, box.bottom - 1).matrixTransform(matrix);
      return { left: topLeft.x, right: bottomRight.x, top: topLeft.y, bottom: bottomRight.y };
    });
    let phaseLotWidth;
    for (const view of ['phase', 'whole']) {
      await page.getByRole('button', { name: view === 'phase' ? 'Phase 1A' : 'Whole site', exact: true }).click();
      await map.scrollIntoViewIfNeeded();
      await page.waitForTimeout(100);
      const out = map.locator('.leaflet-control-zoom-out');
      assert.equal(await out.getAttribute('aria-disabled'), 'true', `${view}: cannot zoom out past its fitted extent`);
      const lotWidth = (await map.locator('[data-leaflet-unit="36"]').boundingBox()).width;
      if (view === 'phase') phaseLotWidth = lotWidth;
      else assert.ok(phaseLotWidth > lotWidth * 2, 'Phase 1A remains visibly closer than Whole site');
      assert.equal(await map.locator('[data-phase-area]').count(), view === 'phase' ? 0 : 4);
      await page.mouse.move(0, 0);
      await map.screenshot({ path: `screenshots/extents-${view}-${colorScheme}-${width}.png` });
      const inside = map.locator('.leaflet-control-zoom-in');
      let steps = 0;
      while (await inside.getAttribute('aria-disabled') !== 'true' && steps < 8) {
        await inside.click();
        await page.waitForTimeout(30);
        steps++;
      }
      assert.equal(await inside.getAttribute('aria-disabled'), 'true', `${view}: zoom-in limit is enforced`);
      const [x, y, w, h] = planBounds[view === 'phase' && width < 600 ? 'phaseMobile' : view];
      for (const direction of [-1, 1]) {
        const frame = await map.boundingBox();
        const start = { x: frame.x + frame.width / 2, y: Math.max(100, Math.min(700, frame.y + frame.height / 2)) };
        await page.mouse.move(start.x, start.y);
        await page.mouse.down();
        await page.mouse.move(start.x + direction * Math.min(frame.width * .4, 350), start.y + direction * 180, { steps: 12 });
        await page.mouse.up();
        await page.waitForTimeout(500);
        const bounds = await state();
        assert.ok(bounds.left >= x - 3 && bounds.right <= x + w + 3, `${view}: horizontal panning stays within its extent`);
        assert.ok(bounds.top >= y - 3 && bounds.bottom <= y + h + 3, `${view}: vertical panning stays within its extent`);
      }
      await page.getByRole('button', { name: 'Reset view', exact: true }).click();
      assert.equal(await out.getAttribute('aria-disabled'), 'true');
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.close();
  }
  console.log('Map extents: distinct Phase 1A/Whole site scales, mode-specific zoom limits, bounded panning and Reset passed in desktop/mobile light/dark previews.');
} finally {
  await browser.close();
}
