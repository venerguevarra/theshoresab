import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lotTransform } from '../src/SitePlan/plan-geometry.js';
const units = JSON.parse(readFileSync(new URL('../src/SitePlan/phase-one-units.json', import.meta.url)));

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.addInitScript(() => localStorage.setItem('shores-cookie-choice', 'rejected'));
  await page.goto(new URL('#/lots', process.env.SITE_URL ?? 'http://127.0.0.1:4173/').href);
  await page.waitForFunction(() => document.querySelector('[aria-label="Interactive site plan"]')?.getAttribute('aria-busy') === 'false');
  await page.getByRole('button', { name: 'Whole site', exact: true }).click();
  const host = page.getByRole('region', { name: 'Interactive site plan', exact: true });
  const map = host.locator('svg[aria-hidden="true"][viewBox]');
  const result = await map.evaluate(async (svg, { units, lotTransform }) => {
    // Render each visible geometry layer independently, including its actual SVG masks.
    // This checks painted intersections rather than relying on stacking order to hide them.
    const sourceNodes = [svg, ...svg.querySelectorAll('*')];
    const copy = svg.cloneNode(true);
    const copyNodes = [copy, ...copy.querySelectorAll('*')];
    const properties = ['fill', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'mask', 'clip-path', 'display'];
    sourceNodes.forEach((node, index) => {
      const computed = getComputedStyle(node);
      for (const property of properties) {
        let value = computed.getPropertyValue(property);
        value = value.replace(/url\(["']?[^#)]*#([^"')]+)["']?\)/g, 'url(#$1)');
        copyNodes[index].style.setProperty(property, value);
      }
    });
    const groups = {
      roads: [...copy.querySelectorAll('[data-map-feature="roads"]')],
      blocks: [...copy.querySelectorAll('[data-phase-area]')],
      trees: [...copy.querySelectorAll('[data-map-feature="trees"]')],
      lots: units.map(({ points }) => {
        const parent = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        parent.setAttribute('transform', `matrix(${lotTransform.join(' ')})`);
        const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        polygon.setAttribute('points', points);
        polygon.setAttribute('fill', '#4e687e');
        parent.append(polygon);
        return parent;
      }),
      water: [...copy.querySelectorAll('path')].filter((path) => path.style.fill === 'rgb(159, 197, 220)'),
      ...Object.fromEntries([...copy.querySelectorAll('[data-phase-area]')].map((area) => [`phase-${area.dataset.phaseArea}`, [area]])),
    };
    const width = 1900;
    const height = 1790;
    const layers = {};
    for (const [name, shapes] of Object.entries(groups)) {
      const layer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      layer.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      layer.setAttribute('width', width);
      layer.setAttribute('height', height);
      layer.setAttribute('viewBox', svg.getAttribute('viewBox'));
      for (const defs of copy.querySelectorAll('defs')) layer.append(defs.cloneNode(true));
      for (const shape of shapes) layer.append(shape.cloneNode(true));
      const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(layer)], { type: 'image/svg+xml' }));
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0);
      layers[name] = context.getImageData(0, 0, width, height).data;
      URL.revokeObjectURL(url);
    }
    const counts = {};
    for (const [name, pixels] of Object.entries(layers)) {
      let count = 0;
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 127) count++;
      counts[name] = count;
    }
    const collisions = {};
    const pairs = [['roads', 'blocks'], ['roads', 'lots'], ['roads', 'water'], ['blocks', 'lots'], ['blocks', 'water'], ['lots', 'water']];
    for (const other of ['roads', 'blocks', 'lots', 'water']) pairs.push(['trees', other]);
    const phaseNames = Object.keys(groups).filter((name) => name.startsWith('phase-'));
    phaseNames.forEach((name, index) => phaseNames.slice(index + 1).forEach((other) => pairs.push([name, other])));
    for (const [a, b] of pairs) {
      let count = 0;
      for (let i = 3; i < layers[a].length; i += 4) if (layers[a][i] > 127 && layers[b][i] > 127) count++;
      collisions[`${a}/${b}`] = count;
    }
    return { counts, collisions };
  }, { units, lotTransform });
  console.log(JSON.stringify(result, null, 2));
  for (const [name, count] of Object.entries(result.counts)) assert.ok(count > 1000, `${name} layer is visible`);
  for (const [pair, count] of Object.entries(result.collisions)) assert.equal(count, 0, `${pair} must not overlap`);
  await map.scrollIntoViewIfNeeded();
  await page.mouse.move(1430, 0);
  await host.screenshot({ path: 'screenshots/map-geometry-verified.png', animations: 'disabled' });
} finally {
  await browser.close();
}
