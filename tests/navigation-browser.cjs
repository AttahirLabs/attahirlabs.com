// Check local navigation, menu focus, and the tour handoff without using a store.
const pw = require('playwright');
const assert = require('node:assert/strict');
const engine = process.env.ENGINE || 'chromium';
const site = 'http://127.0.0.1:' + (process.env.SITE_TEST_PORT || 8891);
(async () => {
  const browser = await pw[engine].launch({
    headless: true,
    ...(engine === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  const faults = [];
  try {
    async function testPage(width, enabled = true) {
      const phone = width <= 960;
      const p = await browser.newPage({
        viewport: { width, height: 825 },
        hasTouch: phone,
        serviceWorkers: 'block',
        reducedMotion: 'reduce',
        javaScriptEnabled: enabled,
      });
      p.setDefaultTimeout(6000);
      p.on('pageerror', (error) => faults.push(error.message));
      await p.route('**/*', (route) => {
        const req = route.request();
        if (
          req.method() === 'GET' &&
          (req.url().startsWith(site + '/') || req.url().startsWith('blob:' + site + '/'))
        )
          return route.continue();
        faults.push(req.method() + ' ' + req.url());
        return route.abort();
      });
      await p.addInitScript(() => (window.ATTAHIR_ANALYTICS_DISABLED = true));
      const q = (selector) => p.locator(selector);
      const tap = (selector) => (phone ? q(selector).tap() : q(selector).click());
      await p.goto(site + '/');
      assert.equal(await q('#route.is-tour').count(), 0);
      assert(await q('.al-brand').first().isVisible());
      if (enabled) {
        for (const value of ['S', 'M', 'L']) {
          await tap('[data-size="' + value + '"]');
          assert.equal(await q('#saving').innerText(), '25% off size ' + value);
          const install = new URL(await q('#demo .cta').getAttribute('href'));
          assert.equal(install.origin + install.pathname, 'https://apps.shopify.com/stockclearance');
          assert(!install.searchParams.has('size'));
          await tap('#demo [data-continue]');
          await p.waitForURL('**/apps/stockclearance/?size=' + value + '#walkthrough');
          await p.waitForFunction(
            () =>
              document.querySelector('.is-enhanced') &&
              document.querySelector('#walkthrough').getBoundingClientRect().top < innerHeight * 0.65,
          );
          const top = await q('#walkthrough').evaluate((el) => el.getBoundingClientRect().top);
          assert(top >= 55, 'walkthrough below the header');
          const chosen = q('#demo-panel-0 tr[data-original]');
          assert.equal(await chosen.locator('th').innerText(), value);
          assert.equal(await q('.sample-knit strong').textContent(), value);
          assert.equal(await chosen.locator('.price').innerText(), '$36');
          await tap('#demo-panel-0 [data-discount="20"]');
          assert.equal(await chosen.locator('.price').innerText(), '$38.40');
          assert.equal(await chosen.locator('[data-percent]').innerText(), '20%');
          assert.deepEqual(await q('#demo-panel-0 tbody tr:not([data-original]) .price').allTextContents(), [
            '$48',
            '$48',
          ]);
          await p.goBack();
          await p.waitForURL(site + '/');
        }
        await p.goto(site + '/apps/stockclearance/?size=S&size=L');
        assert.equal(await q('#demo-panel-0 tr[data-original] th').innerText(), 'M');
      }
      await p.goto(site + '/');
      await tap('#hero .cta:first-child');
      await p.waitForURL(site + '/apps/');
      assert(await q('#main a[href="/apps/storechronicle/"]').first().isVisible());
      if (phone && enabled) {
        await tap('[data-menu-toggle]');
        assert.equal(await q('[data-menu-toggle]').getAttribute('aria-expanded'), 'true');
        assert(await q('#site-menu a[href="/blog/"]').isVisible());
        await q('#site-menu a[href="/blog/"]').focus();
        await p.keyboard.press('Escape');
        assert(await q('[data-menu-toggle]').evaluate((b) => b === document.activeElement));
        assert(await q('#site-menu a[href="/blog/"]').isHidden());
        await tap('[data-menu-toggle]');
        await p.touchscreen.tap(5, 700);
        assert(await q('#site-menu a[href="/blog/"]').isHidden());
        await tap('[data-menu-toggle]');
      } else if (enabled) {
        for (const [name, amount] of [
          ['apps', 6],
          ['tools', 4],
        ]) {
          const item = '#site-menu .nav-item-' + name;
          const button = item + ' button';
          const choices = '#' + name + '-links';
          await q(item + ' > a').focus();
          await p.keyboard.press('ArrowDown');
          assert.equal(await q(choices + ' a').count(), amount);
          assert(
            await q(choices + ' a')
              .first()
              .evaluate((a) => a === document.activeElement),
          );
          await p.keyboard.press('Escape');
          assert(await q(button).evaluate((b) => b === document.activeElement));
          assert(await q(choices).isHidden());
          await q(item + ' > a').hover();
          await q(choices).waitFor({ state: 'visible' });
          await q(choices + ' a')
            .last()
            .hover();
          assert(await q(choices).isVisible());
          await p.mouse.move(4, 400);
          await p.keyboard.press('Escape');
          await q(choices).waitFor({ state: 'hidden' });
        }
      }
      await tap('#site-menu a[href="/blog/"]');
      await p.waitForURL(site + '/blog/');
      await tap('footer a[href="/contact"]');
      await p.waitForURL(site + '/contact');
      if (phone && enabled) {
        assert(await q('header a[href="/web-design/start/"]').isHidden());
        await tap('[data-menu-toggle]');
      }
      await tap('header a[href="/web-design/start/"]');
      await p.waitForURL(site + '/web-design/start/');
      assert(await q('form[data-project-inquiry]').isVisible());
      const miss = await p.goto(site + '/a-missing-page-for-offline-tests/');
      assert.equal(miss.status(), 404);
      assert(await q('main a[href="/"]').isVisible());
      assert((await q('meta[name=robots]').getAttribute('content')).includes('noindex'));
      await p.close();
      console.log(
        engine,
        width,
        enabled ? 'touch or keyboard, sample continuity and direct links' : 'unenhanced navigation',
        'passed',
      );
    }
    for (const width of [320, 390, 768, 1024, 1440]) await testPage(width);
    for (const width of [375, 1280]) await testPage(width, false);
    assert.deepEqual(faults, []);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
