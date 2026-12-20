const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const domain = 'https://attahirlabs.com';
const app = '/apps/stockclearance/';
const guides = [app+'mark-down-one-shirt-size/', '/blog/dead-stock-prevention-guide-shopify-slow-movers/',
  '/blog/schedule-shopify-markdowns-with-a-minimum-price/', '/blog/best-shopify-dead-stock-apps/', '/blog/post-holiday-overstock-shopify/'];
const titles = new Set();
const html = read(app+'index.html');
const sitemap = read('sitemap.xml');
const schemas = text => Array.from(text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g), m=>JSON.parse(m[1]));
for (const route of [app, ...guides]) {
  const page = read(route+'index.html');
  const title = page.match(/<title>([^<]+)<\/title>/)?.[1];
  assert.ok(title && !titles.has(title), route);
  titles.add(title);
  assert.ok(page.includes('rel="canonical" href="'+domain+route+'"'), route);
  assert.ok(sitemap.includes('<loc>'+domain+route+'</loc>'), route);
  assert.ok(schemas(page).length, route);
  assert.equal((page.match(/<h1\b/g)||[]).length, 1, route);
  assert.doesNotMatch(page, /all current StockClearance features are free/i);
  if (route !== app) assert.ok(page.includes(app+'#automatic-markdowns') || page.includes(app+'#stock-reviews'), route);
}
for (const id of ['stock-reviews','automatic-markdowns','faq','pricing','price-preview-video']) {
  assert.equal(html.split('id="'+id+'"').length,2,id);
}
const product = schemas(html).find(x=>x['@type']==='SoftwareApplication');
assert.equal(product.url,domain+app);
assert.ok(html.includes('src="'+new URL(product.image).pathname+'"'));
for (const feature of product.featureList) assert.ok(html.includes('<h3>'+feature+'</h3>'),feature);
const faq = schemas(html).find(x=>x['@type']==='FAQPage');
const escape = s=>s.replaceAll('&','&amp;').replaceAll("'",'&#39;').replaceAll('"','&quot;');
for (const {name,acceptedAnswer} of faq.mainEntity) {
  assert.ok(html.includes('<summary>'+escape(name)+'</summary><p>'+escape(acceptedAnswer.text)+'</p>'),name);
}
assert.match(html, /exactly one variant and one unit in stock/);
assert.match(html, /saved original price/);
assert.match(html, /does not reset that clock/);
console.log('Verified discovery across the app page and five guides');
