import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const pricing = JSON.parse(readFileSync(new URL('../src/SitePlan/phase-one-pricing.json', import.meta.url)));
const inventory = JSON.parse(readFileSync(new URL('../src/SitePlan/phase-one-inventory.json', import.meta.url)));
const sourceRows = readFileSync(new URL('../docs/phase-one-pricing-source.csv', import.meta.url), 'utf8')
  .trim().split(/\r?\n/).slice(1).map((line) => line.split(',').map(Number));
const source = new Map(sourceRows.map(([unit, appraised, presale, pdfPage]) => [unit, { appraised, presale, pdfPage }]));
const numbers = Object.keys(pricing.appraisedValuesCad).map(Number);
assert.equal(source.size, 74);
assert.equal(numbers.length, 74);
assert.deepEqual(Array.from({ length: 77 }, (_, i) => i + 1).filter((n) => !numbers.includes(n)), [38, 40, 49]);
assert.equal(Object.values(pricing.appraisedValuesCad).reduce((sum, value) => sum + value, 0), 10060953);
assert.equal(pricing.sourceAggregateCad - pricing.transcribedAggregateCad, 2, 'Retain the documented source-total discrepancy');
for (const [unit, row] of source) {
  assert.equal(pricing.appraisedValuesCad[unit], row.appraised, `Unit ${unit} matches its source row`);
  assert.equal(row.appraised * 70, Math.round(row.presale * 100), `Unit ${unit}: exact 30% discount in cents`);
  assert.equal(row.pdfPage, unit <= 26 ? 35 : unit <= 56 ? 36 : 37);
}

const appraisedFormat = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
const presaleFormat = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 2 });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('shores-cookie-choice', 'accepted'));
  await page.goto(new URL('#/lots', process.env.SITE_URL ?? 'http://127.0.0.1:4173/').href, { waitUntil: 'domcontentloaded' });
  const map = page.getByRole('region', { name: 'Interactive site plan', exact: true });
  await page.waitForFunction(() => document.querySelector('[aria-label="Interactive site plan"]')?.getAttribute('aria-busy') === 'false');
  const details = page.getByRole('complementary', { name: 'Unit details' });
  for (let unit = 1; unit <= 77; unit++) {
    await map.locator(`[data-leaflet-unit="${unit}"]`).press('Enter');
    await details.getByRole('heading', { name: `Unit ${unit}`, exact: true }).waitFor();
    const row = source.get(unit);
    if (inventory[unit]?.status === 'Sold') {
      assert.equal(await details.getByText('Calculated presale · CAD', { exact: true }).count(), 0, `Sold unit ${unit} has no presale offer`);
      assert.equal(await details.getByRole('link').count(), 0);
      if (row) assert.ok((await details.locator('dl').innerText()).includes(appraisedFormat.format(row.appraised)));
      else assert.equal(await details.getByText('Appraised value', { exact: true }).count(), 0, `Missing source unit ${unit} stays unpriced`);
    } else {
      assert.ok(row, `Unsold unit ${unit} has an explicit source value`);
      await details.getByText(presaleFormat.format(row.presale), { exact: true }).waitFor();
      await details.getByText(`Appraised value: ${appraisedFormat.format(row.appraised)}`, { exact: true }).waitFor();
      assert.match(await details.innerText(), /30% below appraised value/);
      assert.doesNotMatch(await details.innerText(), /2020|Dec(?:ember)?\.? 1/);
      assert.equal(await details.getByRole('link').getAttribute('href'), `#/contact?unit=${unit}`);
    }
  }
  console.log('Prices: all 77 popups match unit-keyed source rows; 74 appraisal entries, 71 calculated offers, 3 missing values, exact 30% calculations and sold suppression passed.');
} finally {
  await browser.close();
}
