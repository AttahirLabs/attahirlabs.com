const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const catalog = JSON.parse(read('data/public-apps.json'));
const {elementsWithAttribute} = require('./helpers/html-elements.cjs');
// A pricing or FAQ edit must update all rendered surfaces, not only one page.
const sync = spawnSync(process.execPath, ['tools/sync-product-pages.mjs', '--check'], { cwd: root, encoding: 'utf8' });
assert.equal(sync.status, 0, sync.stdout + sync.stderr);
assert.deepEqual(catalog.products.map(p => p.slug).sort(), ['shelflife', 'stockclearance', 'storechronicle', 'tariffshield']);
const privacy = read('privacy.html');
const stockImages = ["gallery-01-clearance-plan.jpg","gallery-02-variant-review.jpg","gallery-03-price-preview.jpg","gallery-04-automatic-markdowns.jpg","gallery-05-flash-sale.jpg","gallery-06-reports.jpg"];
function jpegSize(image) {
  assert.equal(image.readUInt16BE(0), 0xffd8, 'StockClearance asset must be JPEG');
  let offset = 2;
  while (offset < image.length) {
    assert.equal(image[offset++], 0xff);
    while (image[offset] === 0xff) offset++;
    const marker = image[offset++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = image.readUInt16BE(offset);
    assert.ok(length >= 2 && offset + length <= image.length);
    if ([0xc0,0xc1,0xc2].includes(marker)) return [image.readUInt16BE(offset + 5),image.readUInt16BE(offset + 3)];
    offset += length;
  }
  assert.fail('StockClearance JPEG is missing a supported frame size');
}
for (const p of catalog.products) {
  const html = read(`apps/${p.slug}/index.html`);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  for (const id of ['features', ...(p.screenshots?.length ? ['screenshots'] : []), 'setup', 'pricing', 'faq']) {
    assert.ok(html.includes(`id="${id}"`), `${p.name}: missing ${id} destination`);
  }
  assert.ok(privacy.includes(`id="${p.slug}"`), `${p.name}: privacy anchor must resolve`);
  for (const s of p.screenshots || []) {
    const image = fs.readFileSync(path.join(root, s.src.slice(1)));
    if (p.slug === 'stockclearance') {
      const index = p.screenshots.indexOf(s);
      assert.equal(p.screenshots.length, 6);
      assert.equal(s.src, `/assets/apps/stockclearance/${stockImages[index]}`);
      assert.equal(s.source, `https://attahirlabs.com${s.src}`);
      assert.equal(s.kind, 'illustrated_app_example');
      assert.deepEqual(jpegSize(image), [1600, 900]);
      assert.equal(s.width, 1600); assert.equal(s.height, 900);
      assert.ok(s.alt.length > 15 && s.alt.length <= 64);
      assert.ok(html.includes(`src="${s.src}"`));
    } else {
      assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      const minWidth = p.slug === 'storechronicle' ? 898 : 1000;
      assert.ok(image.readUInt32BE(16) >= minWidth, `${p.name}: screenshot must be legible when expanded`);
      if (p.slug === 'tariffshield' || p.slug === 'storechronicle') {
        assert.equal(s.source, `https://attahirlabs.com${s.src}`);
        assert.equal(s.kind, 'released_app_ui_offline_fixture');
        const revision = p.slug === 'tariffshield' ? 'e9626c0ef22f15f1b3b962eefe477bdceec8ee57' : '12529208d2cb465e1fb287595ac7c3c45633cb6e';
        assert.equal(s.sourceRevision, revision);
        assert.equal(image.readUInt32BE(16), s.width);
        assert.equal(image.readUInt32BE(20), s.height);
      } else {
        assert.ok(s.source.startsWith('https://cdn.shopify.com/app-store/listing_images/'));
      }
    }
  }
  const metadata = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const faq = metadata.find(x => x['@type'] === 'FAQPage');
  assert.equal(faq.mainEntity.length, (html.match(/<details>/g) || []).length);
  const offer = metadata.find(x => x['@type'] === 'SoftwareApplication');
  assert.ok(offer.offers.every(x => x.priceCurrency === 'USD' && x.url === p.listing));
}
const stockPage = read('apps/stockclearance/index.html');
const chronicle = catalog.products.find(p => p.slug === 'storechronicle');
assert.equal(chronicle.listing, 'https://apps.shopify.com/storechangelog');
assert.equal(chronicle.plans.length, 1);
assert.equal(chronicle.plans[0].name, 'Free');
assert.equal(chronicle.plans[0].price, 0);
assert.equal(chronicle.plans[0].trialDays, 0);
const chroniclePage = read('apps/storechronicle/index.html');
assert.match(chroniclePage, /Free — all available features included/);
assert.match(chroniclePage, /no automatic age-based expiry while installed/);
assert.match(chroniclePage, /up to 120 days/);
assert.match(chroniclePage, /100 requests per hour per installation/);
assert.match(chroniclePage, /Event details from the released interface with fictional prices/);
assert.deepEqual(chronicle.screenshots.map(s => path.basename(s.src)), ['price-investigation.png', 'variant-price-preview.png']);
assert.match(chroniclePage, /actor is unknown/i);
assert.doesNotMatch(chroniclePage, /data-release-signup|App Store listing in preparation|Get notified|\$9|\$19|\$90|\$190|seven-day read-only|ChatGPT/);
const terms = read('terms.html');
const pairDisclosure = privacy.split('id="expiry-sharing">')[1]?.split('</section>')[0];
const pairTerms = terms.split('id="expiry-sharing">')[1]?.split('</p>')[0];
for (const doc of [privacy, terms]) assert.equal(doc.split('id="expiry-sharing"').length, 2);
for (const copy of [pairDisclosure, pairTerms]) {
  assert.match(copy, /same (Shopify store|owner)/);
  assert.match(copy, /15 minutes/);
}
assert.match(pairDisclosure, /Customer details, supplier notes and lot names are excluded/);
assert.match(pairDisclosure, /disconnect in either app/);
assert.match(pairDisclosure, /href="\/terms#expiry-sharing"/);
assert.match(pairTerms, /standalone installation leaves sharing off/);
assert.match(terms, /href="\/privacy#expiry-sharing"/);

const chronicleTerms = terms.match(/<h2 id="storechronicle">9\. StoreChronicle Change History and Restoration<\/h2>([\s\S]*?)<h2 id="termination">10\. Termination<\/h2>/)?.[1];
assert.ok(chronicleTerms, 'StoreChronicle retains a scoped terms section');
assert.match(chronicleTerms, /single Free plan/);
assert.match(chronicleTerms, /no app subscription charge/);
assert.match(chronicleTerms, /no automatic age-based expiry while installed/);
assert.match(chronicleTerms, /up to 120 days/);
assert.match(chronicleTerms, /Shorter merchant settings, uninstall cleanup, and applicable privacy deletion requests take precedence/);
assert.match(chronicleTerms, /requires confirmation before attempting a change/);
assert.match(chronicleTerms, /Whole-store, order, and theme restoration are not offered/);
assert.match(chronicleTerms, /href="\/privacy#storechronicle"/);
assert.doesNotMatch(chronicleTerms, /\bStandard\b|\bPro\b|paid plans|downgrade|grace period|seven days|selected plan/);
assert.match(terms, /Last updated: December 30, 2026/);
for (const page of ['index.html', 'apps/index.html']) {
  const html = read(page);
  const card = elementsWithAttribute(html, 'data-app').find(entry => entry.value === 'storechronicle')?.html;
  assert.ok(card, `${page}: StoreChronicle belongs in the public-app cards`);
  assert.match(card, /apps\.shopify\.com\/storechangelog\?/);
  assert.match(card, /utm_campaign=storechronicle/);
  assert.match(card, /Install StoreChronicle/);
  assert.doesNotMatch(card, /Listing in preparation|Get notified/);
}
assert.match(stockPage, /StockClearance screens with sample inventory and prices/);
assert.match(stockPage, /Select any image to enlarge it/);
assert.ok(stockPage.replace(/<[^>]+>/g,'').includes('Clear dead stock. Keep bestsellers at full price.'));
assert.match(stockPage, /2,048 selected variants/);
assert.match(stockPage, /eight market contexts and eight active countries/);
assert.match(stockPage, /B2B company-location and retail contexts are blocked/);
assert.doesNotMatch(stockPage, /45,000|Built for product-level inventory decisions/);
// Trial promises and annual billing must remain specific to each app.
const tariff = catalog.products.find(p => p.slug === 'tariffshield');
const tariffHtml = read('apps/tariffshield/index.html');
assert.equal(tariff.headline, 'What price keeps your margin?');
for (const copy of [tariff.headline, tariff.description, tariff.homeSummary, tariff.summary, tariff.metaDescription,
  tariff.walkthroughDescription, tariff.walkthroughTitle, tariff.homeHeadline, ...tariff.features.flat()]) {
  assert.doesNotMatch(copy, /quartz|slab|HTSUS|filing facts/i);
}
assert.match(tariff.description, /import costs.*each variant/);
assert.match(tariffHtml, /Compare sourcing options/);
assert.match(tariffHtml, /Review price changes/);
assert.match(tariffHtml, /Check profit by variant/);
assert.match(tariffHtml, /Export catalog data and saved quotes/);
assert.match(tariffHtml, /selected U\.S\. quartz surface imports/);
assert.match(tariffHtml, /Complete reviewed filing facts are required\./);
assert(tariffHtml.indexOf('id="estimates"') > tariffHtml.indexOf('id="setup"'));
assert(tariffHtml.indexOf('id="walkthrough"') < tariffHtml.indexOf('id="estimates"'));
assert(tariffHtml.includes(tariff.coverageGuide) && tariffHtml.includes(tariff.guide));
assert.match(tariff.description, /your own rates or broker quotes/);
assert.match(tariffHtml, /Coverage is limited to ordinary General U.S. entries under HTSUS 6810990020, 6810990040 and 7020006000, from supported origins/);
assert.match(tariffHtml, /Unsupported or incomplete inputs produce no estimate/);
assert.match(tariffHtml, /Canada, China, Russia, India, Türkiye, Nicaragua and Malaysia are outside this coverage/);
assert.match(tariffHtml, /Every price update requires explicit confirmation of the displayed variant and amounts/);
assert.match(tariffHtml, /Unknown estimates are blank/);
assert.match(tariffHtml, /Current numeric guidance stops until a reviewed release is active/);
assert.match(tariffHtml, /Use your own rates or quotes to compare sourcing costs and margins across markets/);
assert.match(tariffHtml, /A planning scenario does not verify the rate, classify your goods or produce a reviewed filing estimate/);
assert.equal(tariff.features.length, 6);
assert.deepEqual(tariff.plans.map(({ name, price, period, alternate, trialDays }) => ({ name, price, period, alternate, trialDays })), [
  { name: 'Free', price: 0, period: '', alternate: null, trialDays: 0 }
]);
assert.ok(tariff.plans[0].features.includes('Track unlimited variants.'));
assert.match(tariffHtml, /TariffShield is free\./);
const retiredTariffPricing = /\b(?:Standard|Pro)\b|\$19|paid[ -]plan|10 (?:SKUs|variants)|billed (?:monthly|annually)|free trial|before subscribing/i;
assert.doesNotMatch(tariffHtml, retiredTariffPricing);
const tariffApp = [...tariffHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .map(m => JSON.parse(m[1])).find(x => x['@type'] === 'SoftwareApplication');
assert.deepEqual(tariffApp.offers.map(o => [o.name, o.price]), [['Free', '0']]);
assert.deepEqual(tariff.screenshots.map(s => path.basename(s.src)), ['quote-comparison.png', 'price-review.png']);
assert.match(tariff.screenshotNotice, /rendered offline with fictional products/);
assert.match(tariffApp.image, /quote-comparison\.png$/);
assert.deepEqual(tariffApp.featureList,tariff.features.map(([title])=>title));
assert.match(tariff.screenshots[0].alt, /40% margin.*35%.*86\.67/);
assert.match(tariff.screenshots[1].alt, /proposed prices.*unchecked/);
for (const page of ['index.html', 'apps/index.html']) {
  const html = read(page);
  const card = elementsWithAttribute(html, 'data-app').find(entry => entry.value === 'tariffshield')?.html;
  assert.ok(card, `${page}: retain a public TariffShield surface`);
  assert.ok(card.includes(page === 'index.html' ? tariff.homeSummary : tariff.summary));
  assert.doesNotMatch(card, /Paused|currently paused|data under review/i);
  if (page === 'index.html') {
    assert.doesNotMatch(card, /HTSUS|app-scope/, 'the homepage stays a concise app introduction');
    assert.match(card, /<a href="\/apps\/tariffshield\/">TariffShield<\/a>/);
    assert.match(card, /Install TariffShield/);
  } else {
    assert.doesNotMatch(card, /quartz|filing facts|HTSUS/i);
    assert.match(card, /sourcing options.*target margin/);
    assert.match(card, /Free to use/);
    assert.doesNotMatch(card, retiredTariffPricing);
  }
}
assert.ok(tariffHtml.includes(tariff.scopeNote), 'full current coverage stays on the detailed app page');
assert.doesNotMatch(tariffHtml, /currently paused|temporarily unavailable|wait for verified data|Calculation features shown are paused/i);
for (const page of ['index.html', 'apps/index.html', 'apps/tariffshield/index.html']) {
  assert.doesNotMatch(read(page), /class="availability-notice"/, `${page}: TariffShield notice banner should be hidden`);
}
for (const slug of ['stockclearance', 'shelflife']) {
  assert.ok(catalog.products.find(p => p.slug === slug).plans.filter(p => p.price > 0).every(p => p.trialDays === 14));
}
assert.doesNotMatch(privacy, /Only your alert email address|Shopify Payments/);
assert.match(privacy, /message contents/);
assert.match(privacy, /protected identifiers and deletion-state markers/);
assert.match(privacy, /Google Analytics/);
assert.match(privacy, /href="\/analytics-preferences\/"/);
for (const p of ['index.html', 'apps/index.html', 'apps/storechronicle/index.html']) {
  const html = read(p);
  assert.ok(html.includes('StoreChronicle'));
  assert.doesNotMatch(html, /StoreChangelog|\/apps\/storechangelog\//);
}
assert.match(read('_redirects'), /^\/apps\/storechangelog\/ \/apps\/storechronicle\/ 301$/m);
assert.match(read('sitemap.xml'), /<loc>https:\/\/attahirlabs.com\/apps\/storechronicle\/<\/loc>/);
assert.doesNotMatch(read('sitemap.xml'), /<loc>https:\/\/attahirlabs.com\/apps\/storechangelog\/<\/loc>/);
console.log('Current product pages: shared content, screenshots, privacy links, plan boundaries, and rename redirects verified.');
