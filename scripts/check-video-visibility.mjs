import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const baseUrl = process.env.SITE_URL ?? 'http://127.0.0.1:4173/';
const centerVideo = (video) => {
  const bounds = video.getBoundingClientRect();
  window.scrollTo(0, window.scrollY + bounds.top - (window.innerHeight - bounds.height) / 2);
};
const clipVideo = (video) => window.scrollTo(0, window.scrollY + video.getBoundingClientRect().bottom - window.innerHeight - 1);
const paused = () => document.querySelector('main video').paused;
const playing = () => {
  const video = document.querySelector('main video');
  return !video.paused && !video.muted && video.currentTime > 0;
};

for (const [route, label] of [['home', 'The Shores at Lake Isle teaser'], ['lots', 'Development progress']]) {
  const siteUrl = new URL(`#/${route}`, baseUrl).href;
  const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    for (const colorScheme of ['light', 'dark']) for (const [width, height] of [[1440, 900], [1440, 500], [390, 844], [320, 700]]) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme, hasTouch: width < 600 });
      await page.addInitScript(() => localStorage.setItem('shores-cookie-choice', 'accepted'));
      await page.goto(siteUrl, { waitUntil: 'domcontentloaded' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      assert.match(await page.title(), route === 'home' ? /Recreational Lots/ : /Explore Phase 1A/);
      assert.ok(await page.locator('main h1').count());
      assert.equal(await page.locator('vite-error-overlay').count(), 0);
      await page.evaluate(() => document.fonts.ready);
      const video = page.locator('video').and(page.getByLabel(label));
      await page.waitForFunction(() => document.querySelector('main video')?.readyState >= 1);
      assert.deepEqual(await video.evaluate((element) => ({ paused: element.paused, muted: element.muted, autoplay: element.autoplay })), { paused: true, muted: false, autoplay: false });
      await video.evaluate(centerVideo);
      await page.waitForFunction(playing);
      assert.deepEqual(errors, []);
      await video.evaluate(clipVideo);
      await page.waitForFunction(paused);
      const position = await video.evaluate((element) => element.currentTime);
      await video.evaluate(centerVideo);
      await page.waitForFunction(playing);
      assert.ok(await video.evaluate((element) => element.currentTime) >= position, 'Visibility pause retains playback position');
      await video.evaluate((element) => element.pause());
      await video.evaluate(clipVideo);
      await video.evaluate(centerVideo);
      await page.waitForTimeout(150);
      assert.equal(await video.evaluate((element) => element.paused), true, 'Manual pause is respected');
      await video.press('Space');
      await page.waitForFunction(playing);
      const previous = await video.elementHandle();
      await page.getByRole('navigation').getByRole('link', { name: 'Contact Us' }).click();
      await page.getByRole('heading', { name: 'Ask about a lot or phase', exact: true }).waitFor();
      await page.waitForFunction((element) => element.paused, previous);
      assert.equal(await previous.evaluate((element) => element.paused), true, 'Navigation stops audio');
      await page.close();
    }
    const reduced = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
    await reduced.goto(siteUrl, { waitUntil: 'domcontentloaded' });
    const video = reduced.locator('video').and(reduced.getByLabel(label));
    await video.evaluate(centerVideo);
    await reduced.waitForTimeout(150);
    assert.equal(await video.evaluate((element) => element.paused), true, 'Reduced motion prevents automatic playback');
    await video.press('Space');
    await reduced.waitForFunction(playing);
    await video.evaluate(clipVideo);
    await reduced.waitForFunction(paused);
    await reduced.close();
  } finally {
    await browser.close();
  }

  const strict = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=user-gesture-required'] });
  try {
    for (const width of [1440, 390]) {
      const page = await strict.newPage({ viewport: { width, height: 900 }, hasTouch: width < 600 });
      await page.goto(siteUrl, { waitUntil: 'domcontentloaded' });
      const video = page.locator('video').and(page.getByLabel(label));
      // Playwright evaluate calls can grant user activation. Scroll without granting it
      // so this case exercises a real browser denial of audible automatic playback.
      const session = await page.context().newCDPSession(page);
      await session.send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true, userGesture: false });
      await session.send('Runtime.evaluate', {
        expression: `(${centerVideo.toString()})(document.querySelector('main video'))`,
        userGesture: false,
      });
      const readState = async () => (await session.send('Runtime.evaluate', {
        expression: '({ paused: document.querySelector("main video").paused, muted: document.querySelector("main video").muted, time: document.querySelector("main video").currentTime })',
        returnByValue: true, userGesture: false,
      })).result.value;
      let state;
      for (let attempt = 0; attempt < 100; attempt++) {
        state = await readState();
        if (!state.paused && state.muted && state.time > 0) break;
        await page.waitForTimeout(100);
      }
      assert.equal(state.paused, false, 'Blocked audible autoplay retries without sound');
      assert.equal(state.muted, true, 'Fallback starts muted');
      assert.ok(state.time > 0, 'Fallback playback advances');
      await session.send('Runtime.evaluate', { expression: `(${clipVideo.toString()})(document.querySelector('main video'))`, userGesture: false });
      await page.waitForFunction(paused);
      await session.send('Runtime.evaluate', { expression: `(${centerVideo.toString()})(document.querySelector('main video'))`, userGesture: false });
      await page.waitForFunction(() => !document.querySelector('main video').paused);
      await video.evaluate(element => { element.muted = false; });
      await page.waitForFunction(playing);
      await video.evaluate(element => element.pause());
      await video.evaluate(clipVideo);
      await video.evaluate(centerVideo);
      await page.waitForTimeout(150);
      assert.equal(await video.evaluate(element => element.paused), true, 'Manual pause still works after fallback');
      await page.close();
    }
  } finally {
    await strict.close();
  }
  console.log(`${route}: full-visibility play, one-pixel exit pause, resume, manual pause, reduced motion, navigation and muted-autoplay fallback passed.`);
}
