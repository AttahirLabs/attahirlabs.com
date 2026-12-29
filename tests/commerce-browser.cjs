// Local, deterministic home tour tests. In Chromium test both WebGL and poster
// paths. WebKit runs the input, navigation and reduced-data checks with posters.
const pw = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const assert = require('node:assert/strict');
const engine = process.env.ENGINE || 'chromium';
const origin = 'http://127.0.0.1:' + (process.env.SITE_TEST_PORT || 8891);

(async () => {
  const browser = await pw[engine].launch({
    headless: true,
    ...(engine === 'chromium'
      ? {
          ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
          args: ['--enable-gpu'],
        }
      : {}),
  });
  const errors = [];
  try {
    async function page(width, mode) {
      const p = await browser.newPage({
        viewport: { width, height: width < 460 ? 844 : 920 },
        serviceWorkers: 'block',
        reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference',
      });
      p.setDefaultTimeout(10000);
      const traffic = [];
      let releaseCamera;
      const hold = new Promise((resolve) => (releaseCamera = resolve));
      await p.route('**/*', (route) => {
        const req = route.request();
        const url = req.url();
        if (
          req.method() === 'GET' &&
          (url.startsWith(origin + '/') ||
            url.startsWith('blob:' + origin + '/') ||
            url.startsWith('blob:null/'))
        ) {
          traffic.push(url);
          if (mode === 'slow' && url.includes('/camera.js')) return hold.then(() => route.continue());
          return route.continue();
        }
        errors.push(req.method() + ' ' + url);
        return route.abort();
      });
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (res) => {
        if (res.status() >= 400) errors.push(res.url());
      });
      await p.addInitScript((mode) => {
        window.ATTAHIR_ANALYTICS_DISABLED = true;
        if (mode === 'data') Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
        if (mode === 'fallback') {
          const orig = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
            return /webgl/.test(kind) ? null : orig.call(this, kind, ...args);
          };
        }
        addEventListener('pagereveal', (e) => {
          if (!e.viewTransition) return;
          e.viewTransition.ready.then(
            () => {
              window.linked = document.getAnimations().map((a) => a.effect?.pseudoElement);
            },
            (error) => {
              window.linked = [error.name];
            },
          );
        });
      }, mode);
      await p.goto(origin + '/', { waitUntil: mode === 'slow' ? 'domcontentloaded' : 'load' });
      if (mode !== 'slow') await p.evaluate(() => document.fonts.ready.then(() => true));
      const checkAssets = () => {
        const actors =
          /\/(?:merchant|porter|packer|anatomy|acting|expression|shelfworker|dispatch|ledger|tea)(?:-still[^.]*)?\.(js|webp)/;
        assert(!traffic.some((u) => actors.test(u)), 'Keep character assets out of all app views');
      };
      const loaded = () => traffic.some((url) => /three\.module|street\.mp4|camera\.js/.test(url));
      if (mode === 'data' || mode === 'reduce') {
        assert(!loaded(), 'Leave motion and its assets off when the visitor opts out');
      } else {
        await p.waitForFunction(() => {
          const v = document.getElementById('walk');
          return (
            v.muted &&
            v.playsInline &&
            v.loop &&
            !v.paused &&
            v.currentTime > 0.12 &&
            getComputedStyle(v).opacity === '1'
          );
        });
        assert.equal(await p.evaluate(() => scrollY), 0, 'The shops play before any scroll or gesture');
        checkAssets();
      }
      return { p, loaded, checkAssets, releaseCamera };
    }

    // Use the same native page scroll as a visitor. Wait for the damped camera
    // movement to settle on the requested scene before checking its controls.
    async function move(p, percent, selector) {
      await p.evaluate((percent) => {
        const distance =
          document.getElementById('route').offsetHeight - document.getElementById('stage').clientHeight;
        window.scrollTo({ top: (distance * percent) / 100, behavior: 'instant' });
      }, percent);
      await p.waitForFunction((selector) => {
        const panel = document.querySelector(selector);
        return !panel.inert && Number(getComputedStyle(panel).opacity) > 0.99;
      }, selector);
    }

    for (const width of [390, 1440]) {
      const { p, loaded, checkAssets } = await page(width, engine === 'chromium' ? 'gpu' : 'fallback');
      const q = (s) => p.locator(s);
      assert.equal(
        await q('#rail, #play, #jump, .tour-index, .tour-skip, #seek, #meter, #points, #slider').count(),
        0,
      );
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      if (engine === 'chromium') await q('#stage.rendered').waitFor({ timeout: 18000 });
      await p.mouse.move(20, 350);
      await p.mouse.wheel(0, 100);
      await p.waitForFunction(() => window.scrollY > 50);
      if (engine === 'chromium') {
        assert(loaded());
        await p.waitForFunction(() => document.getElementById('walk').readyState >= 2);
      }
      // Escape suspends the storefront without moving the page.
      await p.keyboard.press('Escape');
      // WebKit can deliver the pending scroll after the Escape keydown.
      await p.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      assert(await q('#walk').evaluate((v) => v.paused));
      assert(Math.abs((await p.evaluate(() => scrollY)) - 100) < 2);
      await q('#hero .cta').first().focus();
      await move(p, 12.8, '#stock');
      assert.equal(await p.evaluate(() => document.activeElement.id), 'stage');
      assert.equal(await q('#stock').evaluate((el) => el.inert), false);
      assert.equal(await q('#hero').evaluate((el) => el.inert), true);
      assert.equal(await q('#demo').evaluate((el) => el.inert), true);
      assert(await q('#walk').evaluate((v) => v.paused));
      assert.match(await q('#stock p').innerText(), /Shopify app.*slow sellers.*clearance sale/);
      assert.deepEqual(
        await q('[data-chapter]').evaluateAll((nodes) => nodes.map((el) => el.dataset.chapter)),
        ['stockclearance', 'shelflife', 'tariffshield', 'storechronicle'],
      );
      await move(p, 30, '#demo');
      await move(p, 0, '#hero');
      // Escape remains in effect until deliberate fresh input.
      await p.mouse.click(5, 305);
      await p.waitForFunction(() => !document.getElementById('walk').paused);
      assert.equal(await q('#hero').evaluate((el) => el.inert), false);
      for (const [start, end, slug, feature, input, output] of [
        [44.7, 54.1, 'shelflife', 'tea', '30', /12 from lot A, then 18 from lot B/],
        [65.6, 75, 'tariffshield', 'margin', '16', /30% margin.*\$93\.34/],
        [86.1, 95.5, 'storechronicle', 'history', '35', /Review the \$35 edit/],
      ]) {
        await move(p, start, '[data-chapter="' + slug + '"]');
        const chapter = q('[data-chapter="' + slug + '"]');
        assert.equal(await chapter.evaluate((e) => e.inert), false);
        assert.equal(await chapter.locator('h2 a').getAttribute('href'), '/apps/' + slug + '/');
        await move(p, end, '[data-exercise="' + feature + '"]');
        const sample = q('[data-exercise="' + feature + '"]');
        assert.equal(await sample.evaluate((e) => e.inert), false);
        await sample.locator('[data-choice="' + input + '"]').click();
        assert.match(await sample.locator('output').innerText(), output);
        assert.equal(await sample.locator('[aria-pressed="true"]').count(), 1);
        const next = new URL(await sample.locator('[data-continue]').getAttribute('href'), origin);
        const install = await chapter.locator('.cta').getAttribute('href');
        assert.equal(await sample.locator('.cta').getAttribute('href'), install);
        assert.equal(new URL(install).origin, 'https://apps.shopify.com');
        assert.equal(next.pathname, '/apps/' + slug + '/');
        assert.equal(next.hash, '#tour-example');
        assert.equal(next.searchParams.get('example'), input);
      }
      await move(p, 100, '[data-exercise="history"]');
      assert.equal(await q('#demo').evaluate((el) => el.inert), true);
      assert.equal(await q('[data-exercise="history"]').evaluate((el) => el.inert), false);
      await move(p, 30.7, '#demo');
      assert.equal(await q('#demo').evaluate((el) => el.inert), false);
      // When scrolling back, an old state must never be visible behind the new choice.
      await q('[data-size="L"]').click();
      assert.equal(await q('.picture strong').textContent(), 'L');
      assert.equal(await q('#saving').textContent(), '25% off size L');
      checkAssets();
      await q('#demo [data-continue]').click();
      await p.waitForURL('**/apps/stockclearance/?size=L#walkthrough');
      if (engine === 'chromium') {
        await p.waitForFunction(() => window.linked);
        const linked = await p.evaluate(() => window.linked);
        for (const part of ['old', 'new', 'group']) {
          assert(
            linked.includes('::view-transition-' + part + '(knit)'),
            part + ' sweater transition is missing',
          );
        }
      }
      assert.equal(await q('.sample-knit strong').textContent(), 'L');
      assert.equal(await q('#demo-panel-0 tr[data-original] th').innerText(), 'L');
      await p.goto(origin + '/apps/');
      await q('[data-app="shelflife"] h3 a').click();
      await p.waitForURL('**/apps/shelflife/');
      if (engine === 'chromium') {
        await p.waitForFunction(() => window.linked);
        const linked = await p.evaluate(() => window.linked);
        for (const part of ['old', 'new', 'group']) {
          for (const element of ['product-name', 'product-icon']) {
            assert(
              linked.includes('::view-transition-' + part + '(' + element + ')'),
              part + ' ' + element + ' transition is missing',
            );
          }
        }
      }
      await p.close();
    }
    if (engine === 'chromium') {
      // An immediate swipe can finish before the GPU module arrives.
      // The camera must catch up even if no further input is delivered.
      const { p, releaseCamera, checkAssets } = await page(390, 'slow');
      await p.evaluate(() => {
        const span =
          document.querySelector('#route').offsetHeight - document.querySelector('#stage').offsetHeight;
        scrollTo({ top: span * 0.075, behavior: 'instant' });
      });
      await p.waitForFunction(() => Number(document.querySelector('.still-room').style.opacity) > 0.8);
      const rest = await p.evaluate(() => scrollY);
      releaseCamera();
      await p.waitForSelector('#stage.rendered');
      assert.equal(await p.evaluate(() => scrollY), rest);
      await move(p, 30.7, '#demo');
      await p.locator('[data-size=L]').click();
      await p.evaluate(() => document.getElementById('film').dispatchEvent(new Event('webglcontextlost')));
      await p.waitForFunction(
        () => getComputedStyle(document.querySelector('#demo .picture')).opacity === '1',
      );
      assert.equal(await p.locator('#demo .picture strong').textContent(), 'L');
      checkAssets();
      await p.close();
    }
    for (const mode of ['data', 'reduce', 'fallback']) {
      const { p, loaded, checkAssets } = await page(390, mode);
      if (mode === 'fallback') {
        await p.locator('.skip-link[href="#apps"]').press('Enter');
        await p.waitForFunction(
          () => document.getElementById('apps').getBoundingClientRect().top < innerHeight * 0.35,
        );
        await p.goto(origin + '/');
        await p.evaluate(() => window.scrollTo(0, 0));
        await move(p, 30.7, '#demo');
        assert(!(await p.locator('#stage').evaluate((el) => el.classList.contains('rendered'))));
        await p.locator('[data-size="S"]').click();
        await move(p, 86.1, '#history');
        const action = p.locator('#history .cta');
        await p.locator('#history h2 a').focus();
        // macOS WebKit uses Option-Tab for links when full keyboard access is off.
        const tabLinks = engine === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
        await p.keyboard.press(tabLinks);
        assert(await action.evaluate((node) => document.activeElement === node));
        assert.equal(new URL(await action.getAttribute('href')).pathname, '/storechangelog');
        await move(p, 95.5, '[data-exercise="history"]');
        await p.locator('[data-exercise="history"] [data-choice="35"]').press('Space');
        assert.match(await p.locator('[data-exercise="history"] output').innerText(), /Review the \$35 edit/);
        await p.locator('#apps').scrollIntoViewIfNeeded();
        assert(await p.locator('#walk').evaluate((v) => v.paused));
        await p.emulateMedia({ reducedMotion: 'reduce' });
        await p.waitForFunction(() => !document.getElementById('route').classList.contains('is-tour'));
      } else {
        assert.equal(await p.locator('#route.is-tour').count(), 0);
        assert(!(await p.locator('#demo').evaluate((el) => el.inert)));
        await p.locator('[data-size="S"]').click();
        assert(!loaded(), mode + ' must not download 3D or film');
      }
      assert.equal(await p.locator('#saving').textContent(), '25% off size S');
      checkAssets();
      await p.close();
    }
    assert.deepEqual(errors, []);
    console.log(
      engine +
        ' local home tour, keyboard, motion opt-out, reduced data, fallback and product transitions passed',
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
