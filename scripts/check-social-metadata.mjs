import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const base = process.env.SITE_BASE ?? '/';
const expectedUrl = `https://theshoresab.ca${base}`;
const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const tag = (attribute, name, valueAttribute = 'content') => {
  const match = html.match(new RegExp(`<[^>]+${attribute}="${name}"[^>]*>`));
  assert.ok(match, `${name} is in the HTML without running JavaScript`);
  return match[0].match(new RegExp(`${valueAttribute}="([^"]+)"`))[1];
};
assert.ok(!html.includes('%BASE_URL%'), 'All base URL placeholders are resolved');
assert.equal(tag('rel', 'canonical', 'href'), expectedUrl);
assert.equal(tag('property', 'og:url'), expectedUrl);
const imageUrl = new URL(tag('property', 'og:image'));
assert.equal(imageUrl.href, `${expectedUrl}images/lake-isle-area-1280.jpg`);
assert.equal(tag('property', 'og:image:secure_url'), imageUrl.href);
assert.equal(tag('property', 'og:image:type'), 'image/jpeg');
assert.equal(tag('name', 'twitter:image'), imageUrl.href);
assert.equal(tag('name', 'twitter:card'), 'summary_large_image');
// Check that the image referenced by the built HTML is actually part of this artifact.
const relativeImage = imageUrl.pathname.slice(base.length);
const image = readFileSync(new URL(`../dist/${relativeImage}`, import.meta.url));
assert.equal(image[0], 0xff);
assert.equal(image[1], 0xd8, 'Social image is a JPEG');
const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
assert.equal(schema.url, expectedUrl);

if (process.env.SITE_URL) {
  const pageUrl = process.env.SITE_URL;
  const headers = { 'User-Agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)' };
  const response = await fetch(pageUrl, { headers });
  assert.equal(response.status, 200);
  const hosted = await response.text();
  assert.ok(hosted.includes(`<meta property="og:image" content="${imageUrl.href}"`));
  assert.ok(hosted.includes(`<meta property="og:url" content="${expectedUrl}"`));
  const asset = await fetch(imageUrl, { headers });
  assert.equal(asset.status, 200, 'Facebook can fetch the referenced image');
  assert.match(asset.headers.get('content-type'), /^image\/jpeg/);
  assert.equal(Buffer.compare(Buffer.from(await asset.arrayBuffer()), image), 0, 'Hosted social image matches the release artifact');
}
console.log(`Social metadata passed for ${base}: correct page identity, HTTPS image, Twitter card and included JPEG.`);
