import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
const siteUrl = process.env.SITE_URL ?? 'http://127.0.0.1:4173/';
const canonicalUrl = new URL(new URL(siteUrl).pathname, 'https://theshoresab.ca/').href;

async function checkPage(page, heading, screenshot, width) {
  await page.getByRole('heading', { level: 1, name: heading }).waitFor({ timeout: 3000 });
  await page.evaluate(() => document.fonts.ready);
  const headingFonts = await page.locator('main h1, main h2, main h3').evaluateAll((headings) => headings.map((element) => getComputedStyle(element).fontFamily));
  assert.ok(headingFonts.every((font) => font.includes('Cormorant Garamond')));
  const controlFonts = await page.locator('main button:visible, main input:not([type="hidden"]):visible, main textarea:visible, main a:visible, nav a').evaluateAll((controls) => controls.map((element) => getComputedStyle(element).fontFamily));
  assert.ok(controlFonts.every((font) => font.includes('DM Sans')));
  await page.locator('main img').evaluateAll((images) => Promise.all(images.map((image) => {
    image.loading = 'eager';
    return image.decode();
  })));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  await page.screenshot({ path: `screenshots/${screenshot}.png`, fullPage: true });
}

try {
  for (const colorScheme of ['light', 'dark']) {
    for (const [width, height] of [[1440, 900], [390, 844], [320, 700]]) {
      const mobile = width <= 390;
      const page = await browser.newPage({ colorScheme, viewport: { width, height }, hasTouch: mobile });
      await page.addInitScript(() => window.localStorage.setItem('shores-cookie-choice', 'accepted'));
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(siteUrl);
      await checkPage(page, 'Lake life, closer to home', `home-${colorScheme}-${width}`, width);
      assert.equal(await page.title(), 'The Shores at Lake Isle | Recreational Lots near Edmonton');
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), canonicalUrl);
      assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /bareland recreational lots near Edmonton/);
      if (width === 1440 && colorScheme === 'light') {
        const sharingImage = await page.locator('meta[property="og:image"]').getAttribute('content');
        assert.equal(sharingImage, new URL('images/lake-isle-area-1280.jpg', canonicalUrl).href);
        const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
        assert.equal(schema['@type'], 'WebSite');
        assert.equal(schema.url, canonicalUrl);
        const sitemap = await page.request.get(new URL('sitemap.xml', siteUrl).href);
        assert.ok(sitemap.ok());
        assert.match(await sitemap.text(), /<loc>https:\/\/theshoresab\.ca\/<\/loc>/);
        const robots = await page.request.get(new URL('robots.txt', siteUrl).href);
        assert.ok(robots.ok());
        assert.match(await robots.text(), /Sitemap: https:\/\/theshoresab\.ca\/sitemap\.xml/);
      }
      const overview = page.getByLabel('The Shores at Lake Isle teaser');
      assert.ok((await overview.locator('source').getAttribute('src')).endsWith('/videos/the-shores-teaser.mp4'));
      const viewLotsLink = page.getByRole('link', { name: 'Find your lot', exact: true });
      assert.equal(await viewLotsLink.getAttribute('href'), '#/lots');
      const visionLink = page.getByRole('link', { name: 'See the vision', exact: true });
      assert.equal(await visionLink.getAttribute('href'), '#/home/overview');
      const homeSections = page.getByRole('main').getByRole('heading', { level: 2 });
      assert.deepEqual(await homeSections.allTextContents(), [
        'The Shores at a glance', 'A weekend escape', 'The long-term vision', 'Planned amenities', 'Exclusive value for early buyers', 'Take the next step',
      ]);
      const facts = page.getByRole('region', { name: 'The Shores at a glance' });
      const navyPanel = await facts.evaluate((section) => getComputedStyle(section).backgroundColor);
      const goldAction = await viewLotsLink.evaluate((link) => getComputedStyle(link).backgroundColor);
      const factsBounds = await facts.boundingBox();
      assert.ok(factsBounds.y + factsBounds.height >= height - 1);
      assert.deepEqual(await facts.locator('dd').allTextContents(), ['77', '200+', '58.6 acres', '36%+', '45–55 min']);
      await facts.getByText('Bareland units in Phase 1A', { exact: true }).waitFor();
      await facts.getByText('Additional approved bareland units in future phases', { exact: true }).waitFor();
      await page.getByText('with future phases extending east and south', { exact: false }).waitFor();
      await facts.getByText('Estimated drive west of Edmonton', { exact: true }).waitFor();
      const valueRows = await facts.locator('dd').evaluateAll((values) =>
        values.map((value) => Math.round(value.getBoundingClientRect().top)));
      assert.equal(new Set(valueRows).size, mobile ? 3 : 1);
      const labelAlignment = await facts.locator('dt').evaluateAll((labels) =>
        labels.map((label) => {
          const caption = label.getBoundingClientRect();
          const value = label.nextElementSibling.getBoundingClientRect();
          return Math.abs(caption.left + caption.width / 2 - value.left - value.width / 2);
        }));
      assert.ok(labelAlignment.every((offset) => offset < 1));
      if (width === 1440 && colorScheme === 'light') {
        await facts.scrollIntoViewIfNeeded();
        const firstValue = facts.locator('dd span').first();
        await firstValue.locator('xpath=ancestor::dl[@data-visible="true"]').waitFor();
        assert.notEqual(await firstValue.evaluate((value) => getComputedStyle(value).animationName), 'none');
        await page.evaluate(() => window.scrollTo(0, 0));
      }
      const phaseLink = page.getByRole('link', { name: 'View presale lots', exact: true });
      assert.equal(await phaseLink.getAttribute('href'), '#/lots');
      const homeContact = page.getByRole('link', { name: 'Request presale details' });
      assert.equal(await homeContact.getAttribute('href'), '#/contact?topic=presale');
      for (const name of ['Exclusive value for early buyers', 'Take the next step']) {
        const card = page.getByRole('region', { name, exact: true });
        assert.equal(await card.evaluate((section) => getComputedStyle(section).backgroundColor), navyPanel);
      }
      const phaseLinkBounds = await phaseLink.boundingBox();
      const contactLinkBounds = await homeContact.boundingBox();
      if (mobile) {
        assert.ok(contactLinkBounds.y > phaseLinkBounds.y);
      } else {
        assert.ok(Math.abs(contactLinkBounds.y - phaseLinkBounds.y) < 1);
      }
      assert.equal(await page.locator('video').count(), 1);
      assert.equal(await page.getByText('Artist’s rendering', { exact: true }).count(), 0);
      assert.equal(await page.getByRole('link', { name: 'Watch the overview' }).count(), 0);
      const lakeLife = page.getByRole('region', { name: 'A weekend escape' });
      await lakeLife.getByText('Highways 16 and 633', { exact: false }).waitFor();
      await lakeLife.getByText('23 km² lake', { exact: false }).waitFor();
      const expandLakePhoto = lakeLife.getByRole('button', { name: /^View photo:/ });
      if (mobile) await expandLakePhoto.tap();
      else {
        await expandLakePhoto.focus();
        await page.keyboard.press('Enter');
      }
      const lakePhotoDialog = page.getByRole('dialog', { name: 'Photo preview' });
      await lakePhotoDialog.waitFor();
      const enlargedLakePhoto = lakePhotoDialog.getByRole('img', { name: 'Aerial view of Isle Lake, The Shores development and the highway beside it', exact: true });
      await enlargedLakePhoto.evaluate((image) => image.decode());
      assert.equal(await enlargedLakePhoto.evaluate((image) => getComputedStyle(image).objectFit), 'contain');
      const fullScreenBounds = await lakePhotoDialog.boundingBox();
      assert.ok(Math.abs(fullScreenBounds.width - width) < 1);
      assert.ok(Math.abs(fullScreenBounds.height - height) < 1);
      const enlargedBounds = await enlargedLakePhoto.boundingBox();
      assert.ok(enlargedBounds.y + enlargedBounds.height <= height + 1);
      await page.screenshot({ path: `screenshots/lake-full-screen-${colorScheme}-${width}.png`, animations: 'disabled' });
      if (mobile) await lakePhotoDialog.getByRole('button', { name: 'Close photo preview' }).tap();
      else await page.keyboard.press('Escape');
      await lakePhotoDialog.waitFor({ state: 'hidden' });
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label')?.startsWith('View photo: Aerial view of Isle Lake'));
      const vision = page.getByRole('region', { name: 'The long-term vision' });
      const amenities = page.getByRole('region', { name: 'Planned amenities' });
      const teaserBounds = await overview.boundingBox();
      const visionPhotoBounds = await amenities.getByRole('button', { name: /^View photo:/ }).first().boundingBox();
      assert.ok(teaserBounds.y + teaserBounds.height <= visionPhotoBounds.y);
      await vision.getByText('a lakeside linear park and interconnected walking trails', { exact: false }).waitFor();
      assert.equal(await amenities.getByText('Concept rendering', { exact: true }).count(), 4);
      assert.deepEqual(await amenities.getByRole('heading', { level: 3 }).allTextContents(), [
        'A place to unwind', 'More time by the water', 'Nature at your doorstep', 'A retreat for every season',
      ]);
      const amenitiesNote = amenities.getByText('Specific amenities, access and timing are subject to final plans.', { exact: false });
      const noteBounds = await amenitiesNote.boundingBox();
      const phaseCardBounds = await page.getByRole('region', { name: 'Exclusive value for early buyers' }).boundingBox();
      assert.ok(phaseCardBounds.y - (noteBounds.y + noteBounds.height) <= 72);
      await page.getByText('Includes artist’s renderings of the planned community.', { exact: true }).waitFor();
      const bannerBounds = await overview.boundingBox();
      const linkBounds = await viewLotsLink.boundingBox();
      assert.ok(linkBounds.y + linkBounds.height < bannerBounds.y);
      assert.ok(linkBounds.height >= 60);
      assert.equal(await viewLotsLink.evaluate((link) => getComputedStyle(link).color), 'rgb(16, 31, 52)');
      assert.equal(await visionLink.evaluate((link) => getComputedStyle(link).color), 'rgb(255, 255, 255)');
      const visionLinkBounds = await visionLink.boundingBox();
      assert.equal(visionLinkBounds.y === linkBounds.y, width > 384);
      await visionLink.click();
      await page.waitForFunction(() => document.activeElement?.id === 'project-overview');
      await visionLink.click();
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'project-overview');
      await page.goBack();
      await overview.scrollIntoViewIfNeeded();
      assert.equal(await overview.evaluate((video) => video.muted || video.defaultMuted), false);
      if (await overview.evaluate((video) => video.paused)) await overview.press('Space');
      await page.waitForFunction(() => {
        const video = document.querySelector('main video');
        return video && !video.autoplay && !video.muted && !video.paused && video.currentTime > 0;
      });
      assert.equal(await overview.evaluate((video) => video.videoWidth), 1280);
      const navRows = await page.getByRole('navigation').getByRole('link').evaluateAll((links) =>
        links.map((link) => link.getBoundingClientRect().top));
      assert.equal(new Set(navRows).size, 1);
      await homeContact.click();
      await page.getByRole('heading', { level: 1, name: 'Ask about a lot or phase' }).waitFor();
      assert.equal(await page.getByLabel('Message', { exact: false }).inputValue(), 'I’d like to learn more about presale pricing and current lot availability at The Shores.');
      await page.goBack();
      await viewLotsLink.click();
      await checkPage(page, 'Find your lot', `lots-${colorScheme}-${width}`, width);
      assert.equal(await page.title(), 'Explore Phase 1A Lots | The Shores at Lake Isle');
      assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /interactive Phase 1A site plan/);
      const sitePlan = page.getByRole('region', { name: 'Find your lot' });
      await page.waitForFunction(() => document.querySelector('[aria-label="Interactive site plan"]')?.getAttribute('aria-busy') === 'false');
      const unitMap = sitePlan.getByRole('region', { name: 'Interactive site plan' });
      assert.equal(await unitMap.locator('[data-leaflet-unit]').count(), 77);
      const phaseOneTab = sitePlan.getByRole('button', { name: 'Phase 1A', exact: true });
      const wholeSiteTab = sitePlan.getByRole('button', { name: 'Whole site', exact: true });
      await wholeSiteTab.click();
      const mapLegend = sitePlan.getByRole('list', { name: 'Map legend' });
      assert.deepEqual(await mapLegend.locator('li').allTextContents(), ['Phase 1A', 'Phase 1B', 'Phase 2', 'Phase 3', 'Phase 4', 'Sold', 'Road corridors', 'Lake and ponds']);
      assert.equal(await unitMap.locator('[data-phase-area]').count(), 4);
      assert.equal(await unitMap.locator('[data-map-feature="roads"] path').count(), 2);
      assert.equal(await unitMap.locator('[data-road-exclusion="registered-lots"] polygon').count(), 77);
      await phaseOneTab.click();
      await page.mouse.move(0, 0);
      await unitMap.screenshot({ path: `screenshots/phase-lake-${colorScheme}-${width}.png` });
      const progressVideo = page.locator('video');
      assert.ok(await progressVideo.evaluate((video) => video.paused && !video.autoplay));
      const gallery = page.getByRole('region', { name: 'A closer look at the site' });
      const listingBounds = await sitePlan.boundingBox();
      const location = page.getByRole('region', { name: 'Find The Shores', exact: true });
      const map = location.locator('iframe[title="Map of The Shores at Lake Isle"]');
      const mapUrl = new URL(await map.getAttribute('src'));
      const mapLink = new URL(await location.getByRole('link', { name: 'Open in Google Maps' }).getAttribute('href'));
      assert.equal(mapUrl.hostname, 'maps.google.com');
      assert.equal(mapUrl.searchParams.get('t'), 'h');
      assert.equal(mapLink.hostname, 'www.google.com');
      assert.equal(mapUrl.searchParams.get('q'), mapLink.searchParams.get('query'));
      const mapBounds = await map.boundingBox();
      const galleryBounds = await gallery.boundingBox();
      const videoBounds = await progressVideo.boundingBox();
      assert.ok(listingBounds.y + listingBounds.height < mapBounds.y && mapBounds.y + mapBounds.height <= videoBounds.y);
      assert.ok(listingBounds.y < videoBounds.y && videoBounds.y + videoBounds.height <= galleryBounds.y);
      if (!mobile) {
        const photos = gallery.getByRole('button', { name: /^View photo:/ });
        const first = await photos.first().boundingBox();
        const last = await photos.nth(2).boundingBox();
        assert.ok(Math.abs(first.x - videoBounds.x) < 1 && Math.abs(last.x + last.width - videoBounds.x - videoBounds.width) < 1);
      }
      if (width === 1440 && colorScheme === 'light') {
        await progressVideo.evaluate(async (video) => {
          await video.play();
          video.pause();
          return video.videoWidth;
        }).then((videoWidth) => assert.equal(videoWidth, 1280));
      }
      if (mobile) {
        await page.getByRole('button', { name: 'Next photos' }).tap();
        await page.getByRole('button', { name: 'Previous photos' }).tap();
      }
      assert.equal(new URL(page.url()).hash, '#/lots');
      assert.equal(await page.getByRole('navigation').getByRole('link', { name: 'Explore Lots' }).getAttribute('aria-current'), 'page');
      const photo = page.getByRole('button', { name: /View photo: Homes and marked ground/ });
      if (mobile) await photo.tap();
      else await photo.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'Photo preview' });
      assert.ok((await dialog.getByRole('heading').evaluate((element) => getComputedStyle(element).fontFamily)).includes('Cormorant Garamond'));
      const fullPhoto = dialog.getByRole('img', { name: 'Homes and marked ground near Lake Isle at sunset' });
      await fullPhoto.evaluate((image) => image.decode());
      assert.equal(await fullPhoto.evaluate((image) => getComputedStyle(image).objectFit), 'cover');
      const frameSize = (image) => [image.clientWidth, image.clientHeight];
      const initialFrame = await fullPhoto.evaluate(frameSize);
      assert.deepEqual(await dialog.getByRole('button').allTextContents(), ['', 'Previous', 'Next']);
      assert.equal(await dialog.getByRole('status').innerText(), '3 of 3');
      await dialog.getByRole('button', { name: 'Next', exact: true }).click();
      const firstPhoto = dialog.getByRole('img', { name: /^Aerial view showing Lake Isle/ });
      await firstPhoto.evaluate((image) => image.decode());
      assert.deepEqual(await firstPhoto.evaluate(frameSize), initialFrame);
      assert.equal(await dialog.getByRole('status').innerText(), '1 of 3');
      if (mobile) await dialog.getByRole('button', { name: 'Previous', exact: true }).tap();
      else await page.keyboard.press('ArrowLeft');
      await fullPhoto.evaluate((image) => image.decode());
      assert.equal(await dialog.getByRole('status').innerText(), '3 of 3');
      await page.screenshot({ path: `screenshots/photo-${colorScheme}-${width}.png`, animations: 'disabled' });
      if (mobile) await dialog.getByRole('button', { name: 'Close photo preview' }).tap();
      else await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await page.getByRole('navigation').getByRole('link', { name: 'Contact Us' }).click();
      await checkPage(page, 'Ask about a lot or phase', `contact-${colorScheme}-${width}`, width);
      assert.equal(await page.title(), 'Lot Inquiries | Contact The Shores at Lake Isle');
      assert.equal(await page.locator('form [placeholder]').count(), 0);
      await page.getByLabel('Name').fill('   ');
      await page.getByLabel('Email').fill('invalid');
      await page.getByLabel('Phone').fill('not a phone');
      const sendInquiry = page.getByRole('button', { name: 'Send inquiry' });
      await sendInquiry.click();
      await page.getByText('Name is required.', { exact: true }).waitFor();
      await page.getByText('Use a valid email address.', { exact: true }).waitFor();
      await page.getByText('Use a valid phone number.', { exact: true }).waitFor();
      await page.getByText('Message is required.', { exact: true }).waitFor();
      await page.screenshot({ path: `screenshots/inquiry-errors-${colorScheme}-${width}.png`, fullPage: true, animations: 'disabled' });
      await page.waitForFunction(() => document.activeElement?.name === 'name');
      await page.getByLabel('Phone').fill('');
      await page.getByLabel('Name').fill('Test Buyer');
      await page.getByLabel('Email').fill('buyer@example.com');
      await page.getByLabel('Message').fill('I would like to visit.');
      await page.getByLabel('Phone').fill('780-555-0100');
      await page.getByLabel('Unit or phase of interest').fill('Phase 1A');
      await page.route('**/*', (route) => {
        if (route.request().method() !== 'POST') return route.fallback();
        return route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, json: { ok: false } });
      });
      await sendInquiry.click();
      await page.getByRole('alert').filter({ hasText: /Online inquiries are unavailable|We couldn’t send your inquiry/ }).waitFor();
      assert.equal(await page.getByLabel('Message').inputValue(), 'I would like to visit.');
      await page.goBack();
      await page.getByRole('heading', { name: 'Find your lot' }).waitFor({ timeout: 3000 });
      await page.reload();
      await page.getByRole('heading', { name: 'Find your lot' }).waitFor({ timeout: 3000 });
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  const cookiePage = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await cookiePage.goto(new URL('#/lots', siteUrl).href);
  const cookieBanner = cookiePage.getByRole('complementary', { name: 'Map & cookies' });
  const cookieLocation = cookiePage.getByRole('region', { name: 'Find The Shores' });
  const embeddedMap = cookieLocation.locator('iframe');
  await cookieBanner.waitFor();
  const bannerBounds = await cookieBanner.boundingBox();
  assert.equal(await cookieBanner.evaluate((banner) => getComputedStyle(banner).position), 'fixed');
  assert.equal(bannerBounds.x, 0);
  assert.equal(bannerBounds.width, 390);
  assert.ok(Math.abs(bannerBounds.y + bannerBounds.height - 844) < 1);
  assert.equal(await embeddedMap.count(), 1);
  await cookiePage.screenshot({ path: 'screenshots/cookies-first-visit-390.png', animations: 'disabled' });
  await cookieBanner.getByRole('button', { name: 'Got it', exact: true }).tap();
  await cookiePage.reload();
  await cookieLocation.waitFor();
  assert.equal(await cookieBanner.count(), 0);
  assert.equal(await embeddedMap.count(), 1);
  await cookieLocation.getByRole('button', { name: 'Map & cookies', exact: true }).tap();
  const cookieDialog = cookiePage.getByRole('dialog', { name: 'Map & cookies' });
  assert.ok((await cookieDialog.getByRole('heading').evaluate((element) => getComputedStyle(element).fontFamily)).includes('Cormorant Garamond'));
  await cookieDialog.getByText(/Google Maps powers our location map/).waitFor();
  assert.equal(await cookieDialog.getByRole('link', { name: 'How Google uses cookies' }).getAttribute('href'), 'https://policies.google.com/technologies/cookies');
  await cookieDialog.getByRole('button', { name: 'Got it', exact: true }).tap();
  await embeddedMap.waitFor();
  await cookiePage.reload();
  await embeddedMap.waitFor();
  assert.equal(await cookieBanner.count(), 0);
  assert.equal(await cookiePage.getByRole('contentinfo').getByRole('button', { name: 'Map & cookies' }).count(), 0);
  for (const choice of ['accepted', 'rejected']) {
    await cookiePage.evaluate((value) => localStorage.setItem('shores-cookie-choice', value), choice);
    await cookiePage.reload();
    await embeddedMap.waitFor();
    assert.equal(await embeddedMap.count(), 1);
  }
  await cookiePage.close();
  const reducedMotionPage = await browser.newPage({ reducedMotion: 'reduce' });
  await reducedMotionPage.goto(siteUrl);
  const reducedMotionFacts = reducedMotionPage.getByRole('region', { name: 'The Shores at a glance' });
  await reducedMotionFacts.scrollIntoViewIfNeeded();
  assert.equal(await reducedMotionFacts.locator('dd span').first().evaluate((value) => getComputedStyle(value).animationName), 'none');
  assert.ok(await reducedMotionPage.getByLabel('The Shores at Lake Isle teaser')
    .evaluate((video) => video.paused && !video.autoplay));
  await reducedMotionPage.close();
} finally {
  await browser.close();
}
