// Offline functional checks. All archive responses are synthetic. Block live requests and writes.
const pw = require('playwright');
const assert = require('node:assert/strict');
const engine = process.env.ENGINE || 'chromium';
const server = 'http://127.0.0.1:' + (process.env.SITE_TEST_PORT || 8891);
const provenance = {
  datasetUpdatedAt: '2026-03-18',
  verifiedThrough: '2026-03-13',
  reviewAfter: '2026-07-23T04:00:00.000Z',
  provenanceStatus: 'legacy_snapshot_untraced',
  usable: false,
};
const historical = {
  rateData: {
    ...provenance,
    state: 'degraded',
    markets: { US: { ...provenance, state: 'review_required' } },
  },
  rates: [
    {
      origin: { code: 'JP', name: 'Japan' },
      destination: 'US',
      region: 'Asia',
      rate: 15,
      rateState: 'historical',
      rateDataState: 'review_required',
    },
  ],
};
(async () => {
  const errors = [];
  const browser = await pw[engine].launch({
    headless: true,
    ...(engine === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  try {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      window.ATTAHIR_ANALYTICS_DISABLED = true;
    });
    let archive = false,
      calls = 0;
    await ctx.route('**/*', (route) => {
      const req = route.request();
      if (req.method() === 'GET' && req.url().startsWith(server + '/') && !req.url().includes('/api/'))
        return route.continue();
      if (
        archive &&
        req.method() === 'GET' &&
        req.url().startsWith('https://duty-calc-api-production.up.railway.app/api/v1/')
      ) {
        calls++;
        const json = req.url().endsWith('/markets')
          ? { markets: [{ code: 'US', name: 'United States', rateCount: 1 }] }
          : archive === 'bad'
            ? { ...historical, rateData: { ...historical.rateData, usable: true } }
            : historical;
        return route.fulfill({ json, headers: { 'Access-Control-Allow-Origin': server } });
      }
      errors.push('Unexpected request ' + new URL(req.url()).pathname);
      return route.abort();
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror', (e) => errors.push(e.message));
    const el = (id) => page.locator('#' + id);
    const calculate = () => page.locator('#shippingForm button[type="submit"]').click();
    const read = (id) => el(id).textContent();
    const widthCheck = async () =>
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 870 });
      await page.goto(server + '/shipping/');
      await widthCheck();
      assert.match(await read('estimateList'), /\$35\.70–\$45\.55/);
      await page.locator('[value="metric"]').check();
      assert.equal(await el('weight').inputValue(), '2.26796185');
      assert.equal(await el('length').inputValue(), '50.8');
      assert(await el('results').isHidden());
      await calculate();
      assert.equal(await read('billableWeight'), '12 lb');
      assert.match(await read('estimateList'), /\$35\.70–\$45\.55/);
      assert.match(await read('weight-reason'), /5\.44 kg/);
      await el('weight').fill('9.0718474');
      await el('destinationCountry').selectOption('CA');
      await calculate();
      assert.equal(await read('zoneLabel'), 'Domestic');
      assert.equal(await read('billableWeight'), '20 lb');
      for (let i = 0; i < 3; i++) {
        await page.locator('[value="imperial"]').check();
        await page.locator('[value="metric"]').check();
      }
      await calculate();
      assert.equal(await read('billableWeight'), '20 lb');
      await el('destinationCountry').selectOption('JP');
      await el('speedPreference').selectOption('urgent');
      await calculate();
      assert.equal(await read('zoneLabel'), 'International');
      assert.match(await read('estimateList'), /\$192\.08/);
      await el('orderValue').fill('-1');
      assert(await el('results').isHidden());
      await calculate();
      assert(await el('formError').isVisible());
      assert(await el('results').isHidden());
      await page.locator('button[type="reset"]').click();
      await el('results').waitFor({ state: 'visible' });
      assert.equal(await el('weight').inputValue(), '5');
      assert.equal(await read('zoneLabel'), 'Cross-border');
      await page.locator('details > summary').click();
      await widthCheck();
      await page.goto(server + '/duty/');
      assert.equal(await page.locator('#calcBtn, #customsValue, script[src^="/duty/"]').count(), 0);
      assert.equal(await page.locator('.checks input').count(), 5);
      for (const item of await page.locator('.checks input').all()) await item.check();
      assert.equal(await read('duty-count'), '5 of 5');
      await el('clear-checks').click();
      assert.equal(await read('duty-count'), '0 of 5');
      await widthCheck();
      await page.goto(server + '/duty/rates/');
      assert.equal(calls, 0);
      archive = 'bad';
      await el('load-rates').click();
      await page.waitForFunction(() =>
        document.querySelector('#count').textContent.includes('could not be verified'),
      );
      assert(await el('rate-table').isHidden());
      assert.doesNotMatch(await read('tbody'), /%/);
      archive = 'valid';
      await el('load-rates').click();
      await el('rate-table').waitFor();
      assert.equal(calls, 4);
      assert.match(await read('tbody'), /Japan.*15%.*Historical.*Review required/);
      await el('search').fill('other');
      assert.match(await read('count'), /0 of 1/);
      await el('search').fill(' JP ');
      assert.match(await read('count'), /1 of 1/);
      await el('marketFilter').selectOption('US');
      await widthCheck();
      await el('load-rates').click();
      assert(await el('rate-table').isHidden());
      await el('load-rates').click();
      assert.equal(calls, 4);
      archive = false;
      calls = 0;
      assert.deepEqual(errors, []);
      console.log(engine, width, 'shipping, validation, duty, archive passed');
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
