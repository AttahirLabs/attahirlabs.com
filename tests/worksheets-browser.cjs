// Run against the local static build. Exercise the article, URL and keyboard paths.
const pw = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const engine = process.env.ENGINE || 'chromium';
const site = 'http://127.0.0.1:' + (process.env.SITE_TEST_PORT || 8891);
const cases = {
  'post-holiday-overstock-shopify': ['16 weeks', /24 units left/],
  'dead-stock-clearance-q2-2026': ['12 weeks', /12 units left/],
  'dead-stock-prevention-guide-shopify-slow-movers': ['12 weeks', /16 units left/],
  'schedule-shopify-markdowns-with-a-minimum-price': ['$32.00', /floor raises it to \$32/],
  'how-to-calculate-landed-cost': ['$10.00', /subtotal/i],
  'amazon-fba-landed-cost-guide': ['$8.77', /8,771\.08/],
};
(async () => {
  const browser = await pw[engine].launch({
    headless: true,
    ...(engine === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  const faults = [];
  try {
    const ctx = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' });
    await ctx.addInitScript(() => {
      window.ATTAHIR_ANALYTICS_DISABLED = true;
    });
    await ctx.route('**/*', (route) => {
      const req = route.request();
      if (
        req.method() === 'GET' &&
        (req.url().startsWith(site + '/') || req.url().startsWith('blob:' + site + '/')) &&
        !req.url().includes('/api/')
      )
        return route.continue();
      faults.push(req.method() + ' ' + req.url());
      return route.abort();
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(5500);
    p.on('pageerror', (e) => faults.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) faults.push(r.url());
    });
    const out = p.locator('.sheet-result b');
    const result = p.locator('.sheet-result');
    const input = (id, value) => p.locator('#sheet-' + id).fill(value);
    const reset = async () => {
      await p.locator('[data-reset]').focus();
      await p.keyboard.press('Enter');
    };
    const expect = async (text, regex) => {
      assert.equal(await out.textContent(), text, p.url());
      if (regex) assert.match(await result.textContent(), regex);
    };
    for (const width of [320, 390, 810, 1440]) {
      await p.setViewportSize({ width, height: width < 600 ? 844 : 960 });
      await p.goto(site + '/tools/');
      const links = await p
        .locator('.tool-directory a[href$="#worksheet"]')
        .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      assert.equal(links.length, 3);
      for (const [slug, [price, summary]] of Object.entries(cases)) {
        const url = '/blog/' + slug + '/#worksheet';
        if (width === 390 && links.includes(url)) {
          await p.goto(site + '/tools/');
          await p.locator('.tool-directory a[href="' + url + '"]').click();
          await p.waitForURL(site + url);
        } else await p.goto(site + url);
        await p.locator('.sheet-result').waitFor();
        await p.evaluate(() => document.fonts.ready.then(() => true));
        await p.waitForFunction(
          () => document.getElementById('worksheet').getBoundingClientRect().top < innerHeight * 0.6,
        );
        const y = await p.locator('#worksheet').evaluate((el) => el.getBoundingClientRect().top);
        assert(y > 55, 'Title visible below fixed menu, y=' + y);
        await expect(price, summary);
        if (process.env.QA_SHOTS && [390, 1440].includes(width)) {
          fs.mkdirSync(process.env.QA_SHOTS, { recursive: true });
          await p.screenshot({ path: process.env.QA_SHOTS + '/' + width + '-' + slug + '.jpg', quality: 92 });
        }
        const kind = await p.locator('[data-sheet]').getAttribute('data-sheet');
        if (kind === 'cover') {
          await input('sold', '0');
          await expect('Pace unknown');
          await input('period', '0');
          await expect('', /whole number/);
          await input('period', '4');
          await input('sold', '3');
          await input('ahead', '1');
          await input('available', '8');
          await expect('10.67 weeks', /8 units left/);
          await input('available', '0');
          await expect('0 units left');
          await input('sold', '1.2');
          await expect('', /whole number/);
        } else if (kind === 'landed') {
          await input('damaged', '10000000');
          await expect('', /At least one unit/);
          await input('damaged', '0');
          await input('entry', '');
          await input('goods', '20.01');
          await input('inbound', '4');
          await input('received', '2');
          await expect('$12.01', /pending/);
          await input('entry', '0');
          await expect('$12.01', /Includes/);
          await input('entry', '0.04');
          await expect('$12.03', /Includes/);
          await input('entry', '-1');
          await expect('', /two decimal/);
          await reset();
          if (slug.startsWith('amazon-')) {
            await input('damaged', '20');
            await expect('$8.95');
          }
        } else {
          await input('discount', '15');
          await expect('$32.00', /price is \$34\.00/);
          await input('margin', '100');
          await expect('', /two decimal/);
          await input('margin', '90');
          await expect('$240.00', /regular price is below/);
          await input('margin', '30');
          await expect('$34.29');
          await input('margin', '30.001');
          await expect('', /two decimal/);
          await input('cost', '1e2');
          await expect('', /Check unit cost/);
          await input('cost', '');
          await expect('', /Check unit cost/);
        }
        await reset();
        await expect(price, summary);
        assert.equal(await p.locator('input[aria-invalid=true]').count(), 0);
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        assert.equal(p.url(), site + url);
      }
    }
    await ctx.close();
    assert.deepEqual(faults, []);
    console.log(engine + ' worksheet checks passed for 6 guides at 4 widths');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
