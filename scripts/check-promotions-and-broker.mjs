import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const siteUrl = process.env.SITE_URL ?? 'http://127.0.0.1:4173/';
const endpoint = process.env.BROKER_TEST_ENDPOINT;
const browser = await chromium.launch({ channel: 'chrome' });

try {
  for (const colorScheme of ['light', 'dark']) {
    for (const width of [1440, 390, 320]) {
      const height = width === 1440 ? 900 : width === 390 ? 844 : 700;
      const page = await browser.newPage({ colorScheme, viewport: { width, height } });
      await page.addInitScript(() => localStorage.setItem('shores-cookie-choice', 'rejected'));
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(new URL('#/contact', siteUrl).href);
      const banner = page.getByRole('complementary', { name: 'Special offer' });
      await banner.getByText('30%', { exact: true }).waitFor();
      await banner.getByText('below appraised value.', { exact: true }).waitFor();
      const action = banner.getByRole('link', { name: 'Explore presale lots' });
      const colors = () => action.evaluate((el) => {
        const style = getComputedStyle(el);
        return [style.backgroundColor, style.color];
      });
      assert.deepEqual(await colors(), ['rgb(189, 155, 96)', 'rgb(16, 31, 52)']);
      await action.hover();
      assert.deepEqual(await colors(), ['rgb(208, 173, 112)', 'rgb(16, 31, 52)']);
      await page.screenshot({ path: `screenshots/promo-hover-${colorScheme}-${width}.png` });
      await page.mouse.move(0, 0);
      await action.focus();
      assert.equal(await action.evaluate((el) => getComputedStyle(el).outlineStyle), 'solid');
      await action.click();
      await page.getByRole('heading', { name: 'Find your lot' }).waitFor();
      await banner.waitFor();
      await page.getByRole('navigation').getByRole('link', { name: 'Home', exact: true }).click();
      await page.getByRole('heading', { name: 'Lake life, closer to home' }).waitFor();
      await banner.waitFor();
      await page.screenshot({ path: `screenshots/promo-home-${colorScheme}-${width}.png` });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await page.getByRole('navigation').getByRole('link', { name: 'Contact Us' }).click();
      const inquiryPanel = await page.locator('main form').locator('..').boundingBox();
      const brokerPanel = await page.getByRole('region', { name: 'Explore your financing options' }).boundingBox();
      if (width >= 1024) {
        assert.ok(brokerPanel.x >= inquiryPanel.x + inquiryPanel.width);
        assert.ok(Math.abs(brokerPanel.y - inquiryPanel.y) < 2);
        assert.ok(inquiryPanel.width > brokerPanel.width * 1.7);
      } else {
        assert.ok(brokerPanel.y >= inquiryPanel.y + inquiryPanel.height);
      }
      await page.screenshot({ path: `screenshots/contact-sections-${colorScheme}-${width}.png`, fullPage: true, animations: 'disabled' });
      await page.getByRole('button', { name: 'Connect with a broker' }).click();
      const dialog = page.getByRole('dialog', { name: 'Let’s talk financing' });
      await dialog.waitFor();
      await dialog.getByLabel('Name', { exact: false }).focus();
      await page.screenshot({ path: `screenshots/broker-compact-${colorScheme}-${width}.png`, animations: 'disabled' });
      const messageToggle = dialog.getByRole('button', { name: 'Add a message (optional)' });
      assert.equal(await messageToggle.getAttribute('aria-expanded'), 'false');
      await messageToggle.click();
      await dialog.getByLabel('Message (optional)').fill('I would like to discuss financing a lot.');
      const contactBounds = await dialog.getByLabel('Name', { exact: false }).boundingBox();
      const messageBounds = await dialog.getByLabel('Message (optional)').boundingBox();
      const phoneBounds = await dialog.getByLabel('Phone (optional)').boundingBox();
      assert.ok(messageBounds.y > phoneBounds.y + phoneBounds.height);
      assert.ok(Math.abs(messageBounds.x - contactBounds.x) < 2);
      await page.screenshot({ path: `screenshots/broker-${colorScheme}-${width}.png`, animations: 'disabled' });
      const submit = dialog.getByRole('button', { name: 'Request an introduction' });
      await submit.click();
      await dialog.getByText('Name is required.', { exact: true }).waitFor();
      await dialog.getByText('Email is required.', { exact: true }).waitFor();
      await dialog.getByText('Consent is required for an introduction.', { exact: true }).waitFor();
      await page.screenshot({ path: `screenshots/broker-errors-${colorScheme}-${width}.png`, animations: 'disabled' });
      await dialog.getByLabel('Name', { exact: false }).fill('  Test Buyer  ');
      await dialog.getByLabel('Email', { exact: false }).fill('invalid');
      await dialog.getByLabel('Phone (optional)').fill('not a phone');
      await submit.click();
      await dialog.getByText('Use a valid email address.', { exact: true }).waitFor();
      await dialog.getByText('Use a valid phone number.', { exact: true }).waitFor();
      await dialog.getByLabel('Email', { exact: false }).fill('buyer@example.com');
      await dialog.getByLabel('Phone (optional)').fill('');
      await dialog.getByRole('checkbox').check();
      if (endpoint) {
        let status = 503;
        let postCount = 0;
        const payloads = [];
        await page.route(endpoint, async (route) => {
          if (route.request().method() !== 'POST') return route.fulfill({ status: 204 });
          postCount += 1;
          payloads.push(route.request().postDataJSON());
          await new Promise((resolve) => setTimeout(resolve, 150));
          await route.fulfill({ status, json: status === 200 ? {} : { error: 'Simulated failure' } });
        });
        await submit.click();
        await dialog.getByRole('alert').waitFor();
        assert.equal(await dialog.getByLabel('Email', { exact: false }).inputValue(), 'buyer@example.com');
        status = 429;
        await submit.click();
        await dialog.getByRole('alert').filter({ hasText: 'Too many attempts' }).waitFor();
        status = 402;
        await submit.click();
        await dialog.getByRole('alert').filter({ hasText: 'unavailable right now' }).waitFor();
        status = 200;
        await submit.click();
        await dialog.getByRole('status').filter({ hasText: 'Your introduction request was sent' }).waitFor();
        assert.equal(postCount, 4);
        assert.equal(payloads[3].name, 'Test Buyer');
        assert.equal(payloads[3].email, 'buyer@example.com');
        assert.equal(payloads[3].inquiryType, 'Mortgage broker introduction');
        assert.equal(payloads[3].message, 'I would like to discuss financing a lot.');
        assert.match(payloads[3].consent, /share my contact details/);
        assert.equal(await dialog.getByLabel('Name', { exact: false }).inputValue(), '');
      } else {
        await submit.click();
        await dialog.getByRole('alert').filter({ hasText: 'not available online yet' }).waitFor();
        assert.equal(await dialog.getByLabel('Email', { exact: false }).inputValue(), 'buyer@example.com');
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await dialog.getByRole('button', { name: 'Close broker request' }).click();
      await dialog.waitFor({ state: 'hidden' });
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  console.log(`Promotion and broker checks passed (${endpoint ? 'mocked delivery' : 'unconfigured delivery'}).`);
} finally {
  await browser.close();
}
