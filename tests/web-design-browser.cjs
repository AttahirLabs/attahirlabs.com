// Local storefront concepts, client brief and video controls. No emails sent.
const pw = require('playwright'),
  assert = require('node:assert/strict');
const server = 'http://127.0.0.1:' + (process.env.SITE_TEST_PORT || 8891),
  engine = process.env.ENGINE || 'chromium';
(async () => {
  const browser = await pw[engine].launch({
    headless: true,
    ...(engine === 'chromium' ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  try {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', serviceWorkers: 'block' });
    const errors = [];
    await ctx.route('**/*', async (r) => {
      const q = r.request();
      if (
        ![server + '/', 'blob:' + server + '/'].some((prefix) => q.url().startsWith(prefix)) ||
        q.method() !== 'GET'
      ) {
        errors.push(q.url().split('?')[0]);
        return r.abort();
      }
      // Stub only the OS email handoff. The draft and fallback still run in the browser.
      if (new URL(q.url()).pathname === '/assets/project-inquiry.js') {
        const response = await r.fetch();
        const script = await response.text();
        const handoff = 'window.location.href = draft.url;';
        assert.ok(script.includes(handoff), 'Stub the mail client before testing the form');
        const body = script.replace(handoff, 'window.draftURL = draft.url;');
        return r.fulfill({ response, body });
      }
      return r.continue();
    });
    await ctx.addInitScript(() => {
      window.ATTAHIR_ANALYTICS_DISABLED = true;
      Object.defineProperty(window.navigator, 'clipboard', {
        value: { writeText: () => Promise.reject('test') },
      });
    });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(6500);
    const loc = (s) => p.locator(s);
    for (const width of [320, 390, 812, 1390]) {
      await p.setViewportSize({ width, height: 870 });
      for (const [route, find] of [
        ['/', '.service-list'],
        ['/web-design/', '.services-grid'],
      ]) {
        for (const service of ['website-design', 'shopify-setup', 'storefront-redesign']) {
          await p.goto(server + route);
          await p.click(find + ' [href$="service=' + service + '"]');
          await p.waitForURL('**/web-design/start/?service=' + service);
          assert.equal(await p.inputValue('#project-service'), service);
          assert.equal(await loc('#project-service').isEnabled(), true);
        }
      }
      await p.goto(server + '/web-design/');
      await loc('#shopify-setup-brief .al-action').click();
      await p.waitForURL('**/web-design/start/?service=shopify-setup');
      assert.equal(await p.inputValue('#project-service'), 'shopify-setup');
      await loc('#project-service').selectOption('storefront-redesign');
      await p.fill('#project-name', 'Test');
      await p.fill('#project-email', 'explorer@example.invalid');
      await p.fill('#project-brief', 'Help make the menu accessible.');
      assert(await loc('[data-inquiry-copy]').isHidden());
      await loc('.inquiry-submit').click();
      assert.equal(await p.evaluate(() => new URL(window.draftURL).protocol), 'mailto:');
      assert(await loc('[data-inquiry-copy]').isVisible());
      await loc('[data-inquiry-copy]').click();
      await loc('[data-inquiry-manual]').waitFor();
      const body = await p.inputValue('#project-copy-text');
      assert.match(body, /Service: Storefront redesign/);
      assert.match(body, /Help make the menu accessible/);
      await loc('#project-service').selectOption('shopify-setup');
      await loc('[data-inquiry-copy]').click();
      assert.match(await p.inputValue('#project-copy-text'), /Service: Shopify store setup/);
      await p.goto(server + '/web-design/');
      await loc('[aria-controls="north"]').click();
      assert(await loc('#north').isVisible());
      await p.waitForFunction(() => document.querySelector('#north img').naturalWidth > 0);
      assert.equal(await loc('[aria-controls="north"]').getAttribute('aria-pressed'), 'true');
      await loc('[aria-controls="alder"]').click();
      await loc('#studio-case img').scrollIntoViewIfNeeded();
      await p.waitForFunction(() => document.querySelector('#studio-case img').naturalWidth > 0);
      assert.ok(
        await loc('#studio-case img').evaluate(
          (image) =>
            image.src === image.closest('a').href &&
            image.naturalWidth === Number(image.getAttribute('width')) &&
            image.naturalHeight === Number(image.getAttribute('height')),
        ),
      );
      for (const id of ['daystem', 'lamsa']) {
        const vid = loc('#' + id + '-walkthrough video');
        await vid.scrollIntoViewIfNeeded();
        const times = await vid.evaluate(async (e) => {
          e.muted = true;
          e.textTracks[0].mode = 'showing';
          await Promise.race([
            e.play(),
            new Promise((_, fail) =>
              setTimeout(
                () =>
                  fail(new Error('video ' + e.readyState + ' ' + e.networkState + ' ' + e.error?.message)),
                6000,
              ),
            ),
          ]);
          e.currentTime = 3;
          return [e.videoWidth, e.videoHeight, e.duration];
        });
        assert(times[0] > 0 && times[2] > 9);
        await p.waitForFunction(
          (key) => document.querySelector('#' + key + '-walkthrough video').currentTime > 3.12,
          id,
        );
        assert.equal(await p.locator('video').evaluateAll((v) => v.filter((el) => !el.paused).length), 1);
      }
      await p.waitForFunction(() => document.querySelectorAll('video')[1].textTracks[0].cues?.length === 4);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      console.log(
        'PASS',
        engine,
        width,
        'seven paths, editable fields, manual copy, concepts, video play and timed captions',
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
