// Exercise the built guide library locally. Block nonlocal requests and writes.
const assert = require('node:assert/strict');
const { guides, featured, categories } = require('../data/guide-index.json');
const engine = process.env.ENGINE || 'chromium';
const base = 'http://127.0.0.1:' + (process.env.SITE_TEST_PORT || 8891);
const url = base + '/blog/';
(async () => {
  const browser = await require('playwright')[engine].launch({
    headless: true,
    ...(engine === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  const errors = [];
  try {
    for (const width of [320, 390, 768, 1440]) {
      const ctx = await browser.newContext({
        viewport: { width, height: 860 },
        reducedMotion: width === 390 ? 'no-preference' : 'reduce',
        serviceWorkers: 'block',
      });
      await ctx.addInitScript(() => {
        window.ATTAHIR_ANALYTICS_DISABLED = true;
        window.addEventListener('pagereveal', (event) => {
          if (event.viewTransition) {
            window.transitionState = 'started';
            event.viewTransition.ready.then(
              () => (window.transitionState = 'visible'),
              (error) => (window.transitionState = error.name),
            );
          }
        });
      });
      await ctx.route('**/*', (r) => {
        if (
          r.request().method() === 'GET' &&
          r
            .request()
            .url()
            .startsWith(base + '/')
        )
          return r.continue();
        errors.push('Unexpected request ' + new URL(r.request().url()).pathname);
        return r.abort();
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(6000);
      page
        .on('pageerror', (e) => errors.push(e.message))
        .on('response', (r) => {
          if (r.status() >= 400) errors.push(r.url());
        });
      const find = (selector) => page.locator(selector);
      const tiles = find('.guide-tile:visible');
      const query = find('#guide-search');
      const widthCheck = async () =>
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await page.goto(url);
      await widthCheck();
      assert.equal(await tiles.count(), 12);
      for (const category of Object.keys(categories)) {
        await find('[data-filter="' + category + '"]').click();
        const total = Object.values(guides).filter((v) => v.category === category).length;
        assert.equal(await tiles.count(), Math.min(total, 12));
        assert.equal(
          await tiles.evaluateAll(
            (els, category) => els.every((e) => e.dataset.topic === category),
            category,
          ),
          true,
        );
        assert((await find('#result-count').innerText()).includes('' + total));
      }
      await find('[data-filter=all]').click();
      await query.fill('post holiday');
      assert.equal(await tiles.first().getAttribute('href'), '/blog/' + featured[0] + '/');
      await query.fill('no-matches-123-<script>');
      assert(await find('.no-results').isVisible());
      assert.equal(page.url(), url);
      await find('.no-results button').click();
      assert(await query.evaluate((e) => e === document.activeElement));
      await find('.more-guides .al-action').click();
      assert.equal(await tiles.count(), 24);
      assert.equal(await tiles.nth(12).evaluate((e) => document.activeElement === e), true);
      await find('.show-all').click();
      assert.equal(await tiles.count(), 72);
      await query.fill('landed costs');
      const target = find('.guide-tile[href="/blog/how-to-calculate-landed-cost/"]:visible');
      assert(await target.isVisible());
      await target.click();
      await page.waitForURL(url + 'how-to-calculate-landed-cost/');
      await page.waitForSelector('.guide-outline');
      if (engine === 'chromium' && width === 390) {
        await page.waitForFunction(() => window.transitionState === 'visible', {}, { timeout: 3500 });
      }
      await widthCheck();
      const outline = find('.guide-outline');
      assert.equal(await outline.evaluate((e) => e.open), width > 840);
      if (width <= 840) await outline.locator('summary').click();
      await find('.guide-outline [href="#worked-example"]').click();
      await page.waitForURL('**/#worked-example');
      await page.waitForFunction(() => {
        const y = document.querySelector('#worked-example').getBoundingClientRect().top;
        return y > 50 && y < innerHeight * 0.55;
      });
      const table = find('.table-scroll').first();
      assert.equal(
        await table.evaluate((e) => e.previousElementSibling.textContent),
        'Scroll sideways to see the full table',
      );
      if (await table.evaluate((e) => e.scrollWidth > e.clientWidth + 2)) {
        assert.equal(await table.getAttribute('tabindex'), '0');
        await table.focus();
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(() => document.querySelector('.table-scroll').scrollLeft > 0);
      }
      await find('a[data-resource-link]').click();
      await page.waitForURL(base + '/shipping/');
      await page.goto(url + 'cusma-usmca-guide/');
      await find('a[data-resource-link]').click();
      await page.waitForURL('**/#sources');
      assert((await find('#sources ol a').count()) >= 7);
      await page.goto(url + 'quartz-countertop-tariffs-2026/');
      assert(!(await find('details#august-2026-archive').evaluate((e) => e.open)));
      await find('#august-2026-archive summary').click();
      assert(await find('[data-tariff-claim-id]').first().isVisible());
      await page.goto(url);
      await find('.journal-pick').click();
      await page.waitForURL(url + featured[0] + '/');
      await page.goBack();
      await page.waitForURL(url);
      await ctx.close();
      console.log(
        engine,
        width,
        'filter, search, show all, guide navigation, examples, table, archive and back passed',
      );
    }
    const jsOff = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    await jsOff.route('**/*', (r) =>
      r
        .request()
        .url()
        .startsWith(base + '/')
        ? r.continue()
        : r.abort(),
    );
    await jsOff.goto(url);
    assert.equal(
      await jsOff.locator('.guide-tile:visible,.journal-pick:visible').count(),
      Object.keys(guides).length,
    );
    assert(await jsOff.locator('.journal-controls').isHidden());
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
