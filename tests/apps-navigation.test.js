const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {elementsWithAttribute} = require('./helpers/html-elements.cjs');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const apps = read('apps/index.html');
const tools = read('tools/index.html');
const sitemap = read('sitemap.xml');
const {products,unlistedApps} = JSON.parse(read('data/public-apps.json'));
const live = elementsWithAttribute(apps,'data-app');
const rows = elementsWithAttribute(apps,'class').filter(e=>e.value==='workflow-row');
assert.equal(rows.length, products.length + unlistedApps.length);
assert.equal(live.length, products.length);
assert.ok(apps.includes('What needs your attention?'));
assert.ok(apps.includes('Four apps for daily operations.'));
assert.ok(!apps.includes('data-auto-scroll'), 'all task links stay in place for pointer and keyboard users');
function verifyListing(html,p,first){
  const targets = [...html.matchAll(/<a\b[^>]*href="(https:\/\/apps\.shopify\.com\/[^"]+)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&')));
  assert.ok(targets.length, p.name);
  assert.equal(targets[0].searchParams.get('utm_content'), first, p.name);
  for (const url of targets) {
    assert.equal(url.origin+url.pathname, p.listing, p.name);
    assert.deepEqual(url.searchParams.getAll('utm_campaign'),[p.slug]);
    assert.deepEqual(url.searchParams.getAll('utm_medium'),['website']);
    assert.deepEqual(url.searchParams.getAll('utm_source'),['attahirlabs']);
    assert.equal(url.searchParams.getAll('utm_content').length,1);
  }
}
for(const p of products){
  const route = '/apps/'+p.slug+'/';
  const row = rows.find(e=>e.opening.includes(`href="${route}"`));
  assert.ok(row?.tag==='a' && row.html.includes(`class="status status-live">${p.name}</span>`), p.name);
  const card=live.find(e=>e.value===p.slug)?.html||'';
  assert.ok(card.includes(`<h3><a href="${route}">${p.name}</a>`) && card.includes(`Install ${p.name}`),p.name);
  assert.doesNotMatch(card, /in preparation|notify me at launch/i);
  verifyListing(card,p,'apps_hub_hero');
  const page=read(route.slice(1)+'index.html');
  verifyListing(page,p,'app_page_hero');
  for(const text of ['Getting started','id="setup"','id="features"','id="pricing"','id="faq"','aria-label="On this page"','SoftwareApplication','FAQPage','/assets/district/product.css?v=',p.icon]){
    assert.ok(page.includes(text),`${p.name} missing ${text}`);
  }
  assert.ok(sitemap.includes(`<loc>https://attahirlabs.com${route}</loc>`));
}
for(const p of unlistedApps){
  const row=rows.find(e=>e.opening.includes(`href="${p.path}"`));
  assert.ok(row?.tag==='a' && row.html.includes(p.name) && row.html.includes(p.status), p.name);
  const page=read(p.path.slice(1)+'index.html');
  assert.ok(page.includes(p.status));
  assert.doesNotMatch(page,/apps\.shopify\.com\/|SoftwareApplication/);
  assert.ok(page.includes('href="#notify"') && page.includes('id="notify"'));
  assert.ok(sitemap.includes(`<loc>https://attahirlabs.com${p.path}</loc>`));
}
for(const content of [apps,tools])assert.ok(content.includes('/assets/district/directory.css?v='));
const main=tools.match(/<main\b[\s\S]*?<\/main>/)?.[0]||'';
for (const [route,label] of [['/apps/stockclearance/#calculator','Inventory cost calculator'],['/duty/','U.S. quartz duty checklist'],['/shipping/','Shipping calculator'],['/tools/access-checker/','Accessibility checker']]) {
  const card = elementsWithAttribute(main,'href').find(e=>e.value===route);
  assert.ok(card?.tag==='a' && card.html.includes(label), route);
}
assert.ok(read('blog/dead-stock-clearance-q2-2026/index.html').includes('utm_content=dead_stock_guide_cta'));
const stock = read('apps/stockclearance/index.html');
for(const detail of ['Plan a sale in three steps.', 'How do I review prices?', 'id="calculator"', 'id="automatic-markdowns"','id="stock-reviews"']) assert.ok(stock.includes(detail),detail);
for(const page of ['/apps/','/tools/'])assert.ok(sitemap.includes(`<loc>https://attahirlabs.com${page}</loc>`));
console.log('Verified app status, tasks, exact install destinations, tracking and calculator links');
