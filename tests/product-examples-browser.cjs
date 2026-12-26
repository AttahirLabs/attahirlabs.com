// Exercise the built site locally. Reject off-origin network calls and stub the signup handler.
const pw = require('playwright');
const engine = process.env.ENGINE || 'chromium';
const assert = require('node:assert/strict');
const server = 'http://127.0.0.1:' + (process.env.SITE_TEST_PORT || 8891);
(async () => {
  const browser = await pw[engine].launch({
    headless: true,
    ...(engine === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  const errors = [];
  try {
    const context = await browser.newContext({ reducedMotion: 'reduce', serviceWorkers: 'block' });
    await context.addInitScript(() => {
      window.ATTAHIR_ANALYTICS_DISABLED = true;
    });
    const calls = [];
    await context.route('**/*', async (route) => {
      const request = route.request();
      if (!request.url().startsWith(server + '/') && !request.url().startsWith('blob:' + server + '/')) {
        errors.push('Off-site request');
        return route.abort();
      }
      if (request.method() === 'GET') return route.continue();
      if (request.url() === server + '/api/release-signup' && request.method() === 'POST') {
        const params = new URLSearchParams(request.postData());
        calls.push(params.get('app'));
        return route.fulfill({ json: { ok: true, message: 'Mock success' } });
      }
      errors.push('Unexpected write');
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', (e) => errors.push(e.message));
    const el = (selector) => page.locator(selector);
    const text = (selector) => el(selector).textContent();
    const open = (route) => page.goto(server + route);
    const go = (slug) => open('/apps/' + slug + '/');
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await open('/tools/');
      await el('main a[href$="#calculator"]').click();
      await page.waitForURL('**/#calculator');
      await el('#units').fill('0');
      assert.equal(await text('#total'), '$0.00');
      await el('#units').fill('-1');
      assert(await el('#calc-error').isVisible());
      assert(await el('.numbers dl').isHidden());
      await el('#units').fill('3');
      await el('#retail').fill('12.35');
      await el('#discount').fill('50');
      assert.equal(await text('#total'), '$18.54');
      assert.equal(await text('#difference'), '-$41.46');
      assert.deepEqual(await el('#walkthrough [data-panel]:visible .price').allTextContents(), [
        '$48',
        '$36',
        '$48',
      ]);
      await el('[data-discount="10"]:visible').click();
      assert.deepEqual(await el('#walkthrough [data-panel]:visible .price').allTextContents(), [
        '$48',
        '$43.20',
        '$48',
      ]);
      await el('[data-step="1"]').click();
      assert.deepEqual(await el('[data-panel]:visible .price').allTextContents(), ['$56', '$63']);
      // WebKit intentionally leaves focus unchanged after a pointer click.
      await el('[data-step="1"]').focus();
      await page.keyboard.press('ArrowRight');
      assert(await el('[data-step="2"]').evaluate((b) => b === document.activeElement));
      await el('[data-discount="25"]:visible').click();
      assert.equal(await text('[data-panel]:visible .price'), '$75');
      assert.equal(await text('[data-panel]:visible [data-age]'), 'Day 151');
      await el('#screenshots a').first().click();
      await el('dialog[open] [data-zoom]').click();
      assert.equal(await el('[data-zoom]').getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('Escape');
      assert(await el('dialog').isHidden());
      await go('shelflife');
      for (const [n, b] of [
        [6, 0],
        [12, 0],
        [18, 6],
        [30, 18],
      ]) {
        await el('[data-option="' + n + '"]').click();
        assert.equal(await text('[data-pick-a]'), 'Pick ' + Math.min(n, 12));
        assert.equal(await text('[data-pick-b]'), b ? 'Pick ' + b : 'Keep');
      }
      await go('tariffshield');
      assert.equal(await el('[data-option="12"]').getAttribute('aria-pressed'), 'true');
      assert.equal(await text('[data-margin]'), '35%');
      for (const quote of [16, 12, 8]) {
        await el('[data-option="' + quote + '"]').click();
        assert.equal(await text('[data-profit]'), '$' + (40 - quote));
        assert.equal(await text('[data-margin]'), ((40 - quote) * 100) / 80 + '%');
        const answer = await text('.sandbox-answer');
        const price = {8: '$80', 12: '$86.67', 16: '$93.34'}[quote];
        assert.ok(answer.includes(price) && answer.includes('40%'), answer);
      }
      // Only the existing example choices can travel from the homepage.
      await open('/apps/tariffshield/?example=16#tour-example');
      assert.equal(await text('[data-margin]'), '30%');
      assert.match(await text('.sandbox-answer'), /\$93\.34/);
      for (const input of ['8&example=16', '-1', '12.5', 'arbitrary', '']) {
        await open('/apps/tariffshield/?example=' + input + '#tour-example');
        assert.equal(await text('[data-margin]'), '35%');
      }
      await open('/apps/shelflife/?example=30&size=S#tour-example');
      assert.equal(await text('[data-pick-b]'), 'Pick 18');
      assert.equal(await text('.sandbox-scene strong'), 'Sencha · Green tea');
      await open('/apps/storechronicle/?example=35&size=L#tour-example');
      assert.equal(await text('.sandbox-scene strong'), 'Everyday knit · Size L');
      assert.equal(await text('[data-now]'), '$35');
      await go('storechronicle');
      await el('[data-option="35"]').click();
      assert.match(await text('.sandbox-answer'), /changed again/);
      await el('[data-option="36"]').click();
      assert.match(await text('.sandbox-answer'), /Preview the earlier/);
      await el('a[href="#demo-panel-1"]').click();
      await el('#demo-panel-1').waitFor();
      await el('#demo-panel-1 a').click();
      await el('dialog[open] img').evaluate((i) => i.decode());
      await el('[data-close]').click();
      for (const app of ['accessshield', 'warrantytracker']) {
        await go(app);
        await el('[data-step="2"]').click();
        assert(await el('#demo-panel-2').isVisible());
        await el('.hero-copy [href="#notify"]').click();
        await el('#signup-email').fill('invalid');
        await el('[data-release-signup] button').click();
        assert.equal(await text('[data-release-signup] [role=status]'), '');
        await el('#signup-email').fill('example@example.invalid');
        await el('[data-release-signup] button').click();
        await page.getByText('Mock success').waitFor();
        assert.deepEqual(calls.splice(0), [app]);
      }
      console.log('PASS', width, '6 product workflows, calculator, image viewer and mock signups');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
