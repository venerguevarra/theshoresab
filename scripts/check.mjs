import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
const siteUrl = process.env.SITE_URL ?? 'http://127.0.0.1:4173/';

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
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://theshoresab.ca/');
      assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /bareland recreational lots near Edmonton/);
      if (width === 1440 && colorScheme === 'light') {
        const sharingImage = await page.locator('meta[property="og:image"]').getAttribute('content');
        assert.equal(sharingImage, 'https://theshoresab.ca/images/lake-isle-area-1280.jpg');
        const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
        assert.equal(schema['@type'], 'WebSite');
        assert.equal(schema.url, 'https://theshoresab.ca/');
        const sitemap = await page.request.get(new URL('sitemap.xml', siteUrl).href);
        assert.ok(sitemap.ok());
        assert.match(await sitemap.text(), /<loc>https:\/\/theshoresab\.ca\/<\/loc>/);
        const robots = await page.request.get(new URL('robots.txt', siteUrl).href);
        assert.ok(robots.ok());
        assert.match(await robots.text(), /Sitemap: https:\/\/theshoresab\.ca\/sitemap\.xml/);
      }
      const overview = page.getByLabel('The Shores at Lake Isle teaser');
      assert.ok((await overview.locator('source').getAttribute('src')).endsWith('/videos/the-shores-teaser.mp4'));
      const viewLotsLink = page.getByRole('link', { name: 'Explore lots', exact: true });
      assert.equal(await viewLotsLink.getAttribute('href'), '#/lots');
      const visionLink = page.getByRole('link', { name: 'See the vision', exact: true });
      assert.equal(await visionLink.getAttribute('href'), '#/home/overview');
      const homeSections = page.getByRole('main').getByRole('heading', { level: 2 });
      assert.deepEqual(await homeSections.allTextContents(), [
        'The Shores at a glance', 'A weekend escape', 'The long-term vision', 'Planned amenities', 'Explore Phase 1A', 'Planning a visit?',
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
      const phaseLink = page.getByRole('link', { name: 'See lot details', exact: true });
      assert.equal(await phaseLink.getAttribute('href'), '#/lots');
      const homeContact = page.getByRole('link', { name: 'Contact The Shores' });
      assert.equal(await homeContact.getAttribute('href'), '#/contact');
      for (const name of ['Explore Phase 1A', 'Planning a visit?']) {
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
      const phaseCardBounds = await page.getByRole('region', { name: 'Explore Phase 1A' }).boundingBox();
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
      await page.waitForFunction(() => {
        const video = document.querySelector('main video');
        return video?.autoplay && video.muted && !video.paused && video.currentTime > 0;
      });
      assert.equal(await overview.evaluate((video) => video.videoWidth), 1280);
      const navRows = await page.getByRole('navigation').getByRole('link').evaluateAll((links) =>
        links.map((link) => link.getBoundingClientRect().top));
      assert.equal(new Set(navRows).size, 1);
      await homeContact.click();
      await page.getByRole('heading', { level: 1, name: 'Ask about a lot or phase' }).waitFor();
      await page.goBack();
      await viewLotsLink.click();
      await checkPage(page, 'Find your lot', `lots-${colorScheme}-${width}`, width);
      assert.equal(await page.title(), 'Explore Phase 1A Lots | The Shores at Lake Isle');
      assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /interactive Phase 1A site plan/);
      const sitePlan = page.getByRole('region', { name: 'Find your lot' });
      const unitMap = sitePlan.getByRole('group', { name: 'Phase 1A unit map' });
      await sitePlan.getByText('Select a numbered lot to view its details.', { exact: true }).waitFor();
      const wholeSiteTab = sitePlan.getByRole('tab', { name: 'Whole site', exact: true });
      const phaseOneTab = sitePlan.getByRole('tab', { name: 'Phase 1A', exact: true });
      assert.deepEqual(await sitePlan.getByRole('tab').allTextContents(), ['Phase 1A', 'Whole site']);
      assert.equal(await phaseOneTab.getAttribute('aria-selected'), 'true');
      assert.equal(await unitMap.getAttribute('data-view'), 'phase');
      assert.equal(await unitMap.getAttribute('data-rotated'), null);
      assert.equal(await sitePlan.getByRole('button', { name: 'View registered plan', exact: true }).count(), 0);
      await wholeSiteTab.click();
      const wholeViewBox = await unitMap.getAttribute('viewBox');
      const wholeMapBounds = await unitMap.boundingBox();
      const wholeScale = await unitMap.evaluate((svg) => svg.getScreenCTM().a);
      assert.equal(await unitMap.getAttribute('data-view'), 'whole');
      assert.deepEqual(await unitMap.locator('[data-phase]').evaluateAll((markers) => markers.map((marker) => marker.dataset.phase)), ['1A', '1B', '2', '3', '4']);
      const mapLegend = sitePlan.getByRole('list', { name: 'Map legend' });
      assert.deepEqual(await mapLegend.locator('li').allTextContents(), [
        'Phase 1A', 'Phase 1B', 'Phase 2', 'Phase 3', 'Phase 4', 'Sold', 'Road corridors', 'Lake and ponds',
      ]);
      const phaseColors = await unitMap.locator('[data-phase-area]').evaluateAll((areas) => areas.map((area) => getComputedStyle(area.querySelector('path')).fill));
      assert.equal(new Set(phaseColors).size, 4);
      assert.ok(phaseColors.every((color) => color !== 'rgb(0, 0, 0)' && color !== 'none'));
      for (const phase of ['1B', '2', '3', '4']) {
        const areaColor = await unitMap.locator(`[data-phase-area="${phase}"] path`).first().evaluate((path) => getComputedStyle(path).fill);
        const keyColor = await mapLegend.locator(`[data-phase-key="${phase}"]`).evaluate((key) => getComputedStyle(key, '::before').backgroundColor);
        assert.equal(areaColor, keyColor);
        assert.equal(await unitMap.locator(`[data-phase-area="${phase}"]`).evaluate((area) => getComputedStyle(area).pointerEvents), 'none');
      }
      assert.equal(await unitMap.getByText('Road allowance', { exact: true }).count(), 2);
      await unitMap.getByText('Road plan 2150 LZ', { exact: true }).waitFor();
      assert.equal(await unitMap.getByText('Pond', { exact: true }).count(), 4);
      assert.equal(await unitMap.locator('[data-map-feature="roads"] path').count(), 2);
      assert.match(await unitMap.locator('[data-map-feature="roads"]').getAttribute('mask'), /^url\(#.+-roads\)$/);
      assert.equal(await unitMap.locator('[data-road-exclusion="registered-lots"] polygon').count(), 77);
      assert.equal(await sitePlan.getByRole('button', { name: 'View whole-site drawing', exact: true }).count(), 0);
      assert.equal(await unitMap.getByText('Future Development', { exact: true }).count(), 0);
      assert.equal(await unitMap.getByRole('button').count(), 77);
      const futurePoint = await unitMap.evaluate((svg) => {
        const point = new DOMPoint(430, 87).matrixTransform(svg.getScreenCTM());
        return { x: point.x, y: point.y };
      });
      await page.mouse.move(futurePoint.x, futurePoint.y);
      await page.mouse.click(futurePoint.x, futurePoint.y);
      assert.equal(await sitePlan.getByRole('group', { name: /quick details/ }).count(), 0);
      assert.equal(await sitePlan.getByRole('complementary', { name: 'Unit details' }).count(), 0);
      assert.equal(await page.getByRole('dialog').count(), 0);
      await unitMap.screenshot({ path: `screenshots/whole-site-${colorScheme}-${width}.png` });
      const soldNumbers = [5, 38, 40, 42, 44, 49];
      assert.deepEqual(await unitMap.locator('[data-status="sold"]').evaluateAll((lots) => lots.map((lot) => Number(lot.dataset.unit))), soldNumbers);
      const resetMap = sitePlan.getByRole('button', { name: 'Reset', exact: true });
      assert.equal(await resetMap.isDisabled(), true);
      await unitMap.getByText('Isle Lake', { exact: true }).waitFor();
      if (mobile) {
        await phaseOneTab.click();
      } else {
        await wholeSiteTab.press('ArrowLeft');
      }
      assert.equal(await phaseOneTab.getAttribute('aria-selected'), 'true');
      await sitePlan.getByRole('tabpanel', { name: 'Phase 1A' }).waitFor();
      assert.notEqual(await unitMap.getAttribute('viewBox'), wholeViewBox);
      assert.equal(await unitMap.getAttribute('data-rotated'), null);
      assert.ok(await unitMap.evaluate((svg) => svg.getScreenCTM().a) > wholeScale * 1.25);
      const southernUnit = await unitMap.getByRole('button', { name: 'Select unit 1', exact: true }).boundingBox();
      const northernUnit = await unitMap.getByRole('button', { name: 'Select unit 25', exact: true }).boundingBox();
      assert.ok(southernUnit.y > northernUnit.y + northernUnit.height);
      assert.equal(await unitMap.getByRole('button', { name: /^Select unit \d+$/ }).count(), 77);
      const phaseMapBounds = await unitMap.boundingBox();
      if (!mobile) assert.ok(Math.abs(phaseMapBounds.height - wholeMapBounds.height) < 2);
      assert.equal(await unitMap.getByRole('img', { name: 'Whole-site overview showing Isle Lake' }).count(), 0);
      assert.ok(await unitMap.evaluate((svg) => Math.abs(svg.getBoundingClientRect().width - svg.parentElement.getBoundingClientRect().width) < 1));
      const phaseFeatures = await unitMap.locator('[data-unit] polygon').evaluateAll((plots) => plots.map((plot) => {
        const { x, y, right, bottom } = plot.getBoundingClientRect();
        return { x, y, right, bottom };
      }));
      assert.ok(phaseFeatures.every((feature) =>
        feature.x >= phaseMapBounds.x && feature.y >= phaseMapBounds.y &&
        feature.right <= phaseMapBounds.x + phaseMapBounds.width && feature.bottom <= phaseMapBounds.y + phaseMapBounds.height));
      assert.equal(await unitMap.getByText('Isle Lake', { exact: true }).count(), 0);
      await page.mouse.move(0, 0);
      await unitMap.screenshot({ path: `screenshots/phase-lake-${colorScheme}-${width}.png` });
      assert.equal(await unitMap.locator('[data-unit][data-status="sold"]').count(), soldNumbers.length);
      const sidePanel = sitePlan.getByRole('complementary', { name: 'Unit details' });
      assert.equal(await sidePanel.isVisible(), false);
      const unselectedMapWidth = (await unitMap.boundingBox()).width;
      const unit36 = unitMap.getByRole('button', { name: 'Select unit 36', exact: true });
      if (mobile) {
        await unit36.locator('polygon').tap();
      } else {
        await unit36.locator('polygon').hover();
        await sitePlan.getByText('Unit 36', { exact: true }).waitFor();
        await page.screenshot({ path: `screenshots/lots-hover-${colorScheme}-${width}.png` });
        const preview = sitePlan.getByRole('group', { name: 'Unit 36 quick details' });
        await preview.getByText('4,840 sq ft', { exact: false }).waitFor();
        await preview.getByText('450 m²', { exact: true }).waitFor();
        assert.equal(await preview.getByText('Price', { exact: true }).count(), 0);
        const previewBounds = await preview.boundingBox();
        const previewInquiryBounds = await preview.getByRole('link', { name: 'Ask about unit 36' }).boundingBox();
        assert.ok(Math.abs(previewBounds.x + previewBounds.width / 2 - previewInquiryBounds.x - previewInquiryBounds.width / 2) < 2);
        await unitMap.hover({ position: { x: 5, y: 5 } });
        await preview.waitFor({ state: 'hidden' });
        await unit36.locator('polygon').hover();
        await preview.waitFor();
        await page.keyboard.press('Escape');
        await sitePlan.getByText('Unit 36', { exact: true }).waitFor({ state: 'detached' });
        await unit36.locator('polygon').click();
        assert.equal(await unit36.evaluate((plot) => getComputedStyle(plot).outlineStyle), 'none');
      }
      const unitDetails = mobile ? page.getByRole('dialog', { name: /Unit 36$/ }) : sidePanel;
      await unitDetails.waitFor();
      assert.equal(await unitDetails.getByText('Status to be confirmed', { exact: true }).count(), 0);
      await unitDetails.getByText('450 m²', { exact: true }).waitFor();
      await unitDetails.getByText('15 m', { exact: true }).waitFor();
      assert.equal(await unitDetails.getByText('Price', { exact: true }).count(), 0);
      const unitDetailsBounds = await unitDetails.boundingBox();
      const inquiryBounds = await unitDetails.getByRole('link', { name: 'Ask about unit 36' }).boundingBox();
      assert.ok(Math.abs(unitDetailsBounds.x + unitDetailsBounds.width / 2 - inquiryBounds.x - inquiryBounds.width / 2) < 2);
      await page.screenshot({ path: `screenshots/lots-details-${colorScheme}-${width}.png`, animations: 'disabled' });
      if (mobile) {
        const dialogBounds = await unitDetails.boundingBox();
        assert.ok(dialogBounds.x >= 12);
        assert.ok(Math.abs(dialogBounds.x - (width - dialogBounds.x - dialogBounds.width)) < 2);
        assert.equal(await sidePanel.isVisible(), false);
        await unitDetails.getByRole('button', { name: 'Close unit details' }).click();
        await unitDetails.waitFor({ state: 'hidden' });
      } else {
        await sidePanel.getByRole('heading', { name: 'Unit 36', exact: true }).waitFor();
        assert.ok((await unitMap.boundingBox()).width < unselectedMapWidth);
        await unitMap.getByRole('button', { name: 'Select unit 37', exact: true }).locator('polygon').hover();
        await sitePlan.getByText('Unit 37', { exact: true }).waitFor();
        const quickInquiry = sitePlan.getByRole('group', { name: 'Unit 37 quick details' }).getByRole('link', { name: 'Ask about unit 37' });
        await quickInquiry.hover();
        assert.equal(await quickInquiry.getAttribute('href'), '#/contact?unit=37');
        await unitMap.hover({ position: { x: 5, y: 5 } });
        await quickInquiry.waitFor({ state: 'hidden' });
        await sidePanel.getByRole('link', { name: 'Ask about unit 36', exact: true }).waitFor();
      }
      assert.equal(await unit36.getAttribute('aria-pressed'), 'true');
      const originalViewBox = await unitMap.getAttribute('viewBox');
      const unitFinder = sitePlan.getByRole('combobox', { name: 'Find a unit' });
      assert.equal(await unitFinder.inputValue(), 'Unit 36');
      await resetMap.click();
      assert.equal(await unit36.getAttribute('aria-pressed'), 'false');
      await unitFinder.and(page.locator('input[value=""]')).waitFor();
      assert.equal(await unitFinder.inputValue(), '');
      assert.equal(await resetMap.isDisabled(), true);
      await sidePanel.waitFor({ state: 'hidden' });
      assert.equal((await unitMap.boundingBox()).width, unselectedMapWidth);
      const soldUnit = unitMap.getByRole('button', { name: 'Select unit 38', exact: true });
      const soldPlot = soldUnit.locator('polygon');
      if (!mobile) {
        await soldPlot.hover();
        const soldPreview = sitePlan.getByRole('group', { name: 'Unit 38 quick details' });
        await soldPreview.getByText('Sold', { exact: true }).waitFor();
        assert.equal(await soldPreview.getByRole('link', { name: /Ask about unit/ }).count(), 0);
      }
      await soldPlot.click();
      const soldDetails = mobile ? page.getByRole('dialog', { name: /Unit 38$/ }) : sidePanel;
      await soldDetails.getByText('Sold', { exact: true }).waitFor();
      await soldDetails.getByText('450 m²', { exact: true }).waitFor();
      assert.equal(await soldDetails.getByRole('link', { name: /Ask about unit/ }).count(), 0);
      assert.equal(await soldDetails.getByText('Price', { exact: true }).count(), 0);
      assert.equal(await soldPlot.evaluate((plot) => getComputedStyle(plot).fill), 'rgb(138, 59, 71)');
      if (mobile) {
        await soldDetails.getByRole('button', { name: 'Close unit details' }).click();
        await soldDetails.waitFor({ state: 'hidden' });
      }
      await resetMap.click();
      assert.equal(await unitMap.locator('[data-unit] text').count(), 77);
      await sitePlan.getByRole('button', { name: 'Zoom in' }).click();
      assert.notEqual(await unitMap.getAttribute('viewBox'), originalViewBox);
      assert.equal(await unitMap.locator('[data-unit] text').count(), 77);
      await resetMap.click();
      assert.equal(await unitMap.getAttribute('viewBox'), originalViewBox);
      assert.equal(await unitMap.locator('[data-unit] text').count(), 77);
      await unitFinder.fill('77');
      await page.getByRole('option', { name: 'Unit 77', exact: true }).waitFor();
      await unitFinder.press('ArrowDown');
      await unitFinder.press('Enter');
      const searchedUnit = mobile ? page.getByRole('dialog', { name: /Unit 77$/ }) : sidePanel;
      if (mobile) {
        await searchedUnit.waitFor();
        await page.keyboard.press('Escape');
        await searchedUnit.waitFor({ state: 'hidden' });
      } else {
        await sidePanel.getByRole('heading', { name: 'Unit 77', exact: true }).waitFor();
      }
      await wholeSiteTab.click();
      assert.equal(await unitMap.getAttribute('viewBox'), wholeViewBox);
      assert.equal(await unitMap.getByRole('button', { name: 'Select unit 77', exact: true }).getAttribute('aria-pressed'), 'true');
      assert.equal(await sitePlan.getByRole('button', { name: 'View whole-site drawing' }).count(), 0);
      await unitMap.getByRole('button', { name: 'Select unit 77', exact: true }).press('Enter');
      const unitInquiry = searchedUnit.getByRole('link', { name: 'Ask about unit 77', exact: true });
      assert.equal(await unitInquiry.evaluate((link) => getComputedStyle(link).backgroundColor), goldAction);
      await unitInquiry.click();
      assert.equal(await page.getByLabel('Unit or phase of interest').inputValue(), 'Phase 1A, Unit 77');
      await page.goBack();
      await page.getByRole('heading', { name: 'Find your lot', exact: true }).waitFor();
      const progressVideo = page.locator('video');
      assert.ok(await progressVideo.evaluate((video) => video.paused && !video.autoplay));
      const gallery = page.getByRole('region', { name: 'A closer look at the site' });
      const planHeader = sitePlan.locator('header');
      assert.equal(await planHeader.evaluate((header) => getComputedStyle(header).backgroundColor), 'rgba(0, 0, 0, 0)');
      assert.equal(await phaseOneTab.getAttribute('aria-selected'), 'true');
      assert.notEqual(
        await phaseOneTab.evaluate((tab) => getComputedStyle(tab).borderBottomColor),
        await wholeSiteTab.evaluate((tab) => getComputedStyle(tab).borderBottomColor),
      );
      await wholeSiteTab.click();
      const planTitleBounds = await planHeader.getByRole('heading', { level: 1 }).boundingBox();
      const unitFinderBounds = await unitFinder.boundingBox();
      const unitMapBounds = await unitMap.boundingBox();
      const planHeaderBounds = await planHeader.boundingBox();
      const planTabsBounds = await sitePlan.getByRole('tablist', { name: 'Site plan view' }).boundingBox();
      const zoomBounds = await sitePlan.getByRole('group', { name: 'Map zoom' }).boundingBox();
      if (!mobile) {
        assert.ok(unitMapBounds.width >= 980);
        const plot = unitMap.getByRole('button', { name: 'Select unit 1', exact: true });
        const nextPlot = unitMap.getByRole('button', { name: 'Select unit 2', exact: true });
        await plot.press('ArrowRight');
        assert.equal(await nextPlot.evaluate((element) => document.activeElement === element), true);
        assert.equal(await nextPlot.evaluate((element) => getComputedStyle(element).outlineStyle), 'none');
        assert.notEqual(await nextPlot.locator('polygon').evaluate((element) => getComputedStyle(element).strokeDasharray), 'none');
      }
      assert.ok(Math.abs(planTitleBounds.x - unitMapBounds.x) < 1);
      assert.ok(Math.abs(planTitleBounds.x - planTabsBounds.x) < 1);
      assert.ok(planHeaderBounds.y + planHeaderBounds.height < planTabsBounds.y);
      assert.ok(Math.abs(zoomBounds.x + zoomBounds.width - unitMapBounds.x - unitMapBounds.width) < 1);
      if (mobile) {
        assert.ok(planTabsBounds.y + planTabsBounds.height < unitFinderBounds.y);
        assert.ok(Math.abs(planTitleBounds.x - unitFinderBounds.x) < 1);
      } else {
        assert.ok(planTabsBounds.x + planTabsBounds.width < unitFinderBounds.x);
        const searchToZoomGap = zoomBounds.x - unitFinderBounds.x - unitFinderBounds.width;
        assert.ok(searchToZoomGap > 0 && searchToZoomGap <= 12);
        assert.ok(Math.abs(planTabsBounds.y + planTabsBounds.height - unitFinderBounds.y - unitFinderBounds.height) < 2);
        assert.ok(Math.abs(zoomBounds.y + zoomBounds.height - unitFinderBounds.y - unitFinderBounds.height) < 2);
      }
      assert.equal(await sitePlan.getByRole('button', { name: 'View registered plan', exact: true }).count(), 0);
      assert.equal(await sitePlan.getByRole('button', { name: 'View whole-site drawing', exact: true }).count(), 0);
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
