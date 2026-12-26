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
      await p.route('**/*', (route) => {
        const req = route.request();
        const url = req.url();
        if (
          req.method() === 'GET' &&
          (url.startsWith(origin + '/') || url.startsWith('blob:' + origin + '/'))
        ) {
          traffic.push(url);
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
      await p.goto(origin + '/');
      await p.evaluate(() => document.fonts.ready.then(() => true));
      const loaded = () => traffic.some((url) => /three\.module|street\.mp4|camera\.js/.test(url));
      assert(!loaded(), 'Defer the 3D runtime and video until interaction');
      return { p, loaded };
    }

    for (const width of [390, 1440]) {
      const { p, loaded } = await page(width, engine === 'chromium' ? 'gpu' : 'fallback');
      const q = (s) => p.locator(s);
      const move = async (value) => {
        await q('#slider').evaluate((slider, n) => {
          slider.dispatchEvent(new Event('pointerdown'));
          slider.value = n;
          slider.dispatchEvent(new Event('input'));
        }, value);
        await p.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
        );
        await q('#slider').dispatchEvent('pointerup');
      };
      await q('#play').focus();
      if (engine === 'chromium') {
        await q('#stage.rendered').waitFor({ timeout: 18000 });
        assert(loaded());
        await p.waitForFunction(() => document.getElementById('walk').readyState >= 2);
      }
      await q('#play').click();
      await p.waitForFunction(() => +document.getElementById('slider').value > 8);
      assert.equal(await q('#play').innerText(), 'Pause tour');
      await p.keyboard.press('Escape');
      assert.equal(await q('#play').innerText(), 'Play tour');
      await move(128);
      assert.equal(await q('#stock').evaluate((el) => el.inert), false);
      assert.equal(await q('#hero').evaluate((el) => el.inert), true);
      assert.equal(await q('#demo').evaluate((el) => el.inert), true);
      assert(await q('#walk').evaluate((v) => v.paused));
      assert.equal(await q('#jump span').innerText(), 'Try example');
      assert.match(await q('#stock p').innerText(), /Shopify app.*slow sellers.*clearance sale/);
      assert.deepEqual(
        await q('[data-chapter]').evaluateAll((nodes) => nodes.map((el) => el.dataset.chapter)),
        ['stockclearance', 'shelflife', 'tariffshield', 'storechronicle'],
      );
      await move(300);
      await move(0);
      assert.equal(await q('#hero').evaluate((el) => el.inert), false);
      assert.equal(await q('#jump span').innerText(), 'StockClearance');
      for (const [start, end, slug, feature, input, output] of [
        [447, 541, 'shelflife', 'tea', '30', /12 from lot A, then 18 from lot B/],
        [656, 750, 'tariffshield', 'margin', '16', /30% margin.*\$93\.34/],
        [861, 955, 'storechronicle', 'history', '35', /Review the \$35 edit/],
      ]) {
        await move(start);
        const chapter = q('[data-chapter="' + slug + '"]');
        assert.equal(await chapter.evaluate((e) => e.inert), false);
        assert.equal(await chapter.locator('a').getAttribute('href'), '/apps/' + slug + '/');
        await move(end);
        const sample = q('[data-exercise="' + feature + '"]');
        assert.equal(await sample.evaluate((e) => e.inert), false);
        await sample.locator('[data-choice="' + input + '"]').click();
        assert.match(await sample.locator('output').innerText(), output);
        assert.equal(await sample.locator('[aria-pressed="true"]').count(), 1);
        const next = new URL(await sample.locator('.chapter-actions a').first().getAttribute('href'),origin);
        assert.equal(next.pathname, '/apps/' + slug + '/');
        assert.equal(next.hash, '#tour-example');
        assert.equal(next.searchParams.get('example'), input);
      }
      await move(1000);
      assert.equal(await q('#demo').evaluate((el) => el.inert), true);
      assert.equal(await q('[data-exercise="history"]').evaluate((el) => el.inert), false);
      assert.equal(await q('#play').innerText(), 'Replay tour');
      await move(307);
      assert.equal(await q('#demo').evaluate((el) => el.inert), false);
      // When scrubbing, an old state must never be visible behind the new choice.
      await q('[data-size="L"]').click();
      assert.equal(await q('.picture strong').textContent(), 'L');
      assert.equal(await q('#saving').textContent(), '25% off size L');
      await q('[data-continue]').click();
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
    for (const mode of ['data', 'reduce', 'fallback']) {
      const { p, loaded } = await page(390, mode);
      if (mode === 'fallback') {
        await p.locator('.tour-skip').click();
        await p.waitForFunction(
          () => document.getElementById('apps').getBoundingClientRect().top < innerHeight * 0.35,
        );
        await p.goto(origin + '/');
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.locator('#slider').focus();
        await p.locator('#slider').evaluate((el) => {
          el.value = '307';
          el.dispatchEvent(new Event('input'));
        });
        await p.waitForFunction(() => !document.getElementById('demo').inert);
        assert(!(await p.locator('#stage').evaluate((el) => el.classList.contains('rendered'))));
        await p.locator('[data-size="S"]').click();
        await p.locator('#slider').focus();
        await p.keyboard.press('End');
        await p.waitForFunction(() => !document.querySelector('[data-exercise=history]').inert);
        assert.equal(await p.locator('#jump span').innerText(), 'All apps');
        await p.locator('#jump').click();
        await p.waitForFunction(
          () => document.getElementById('apps').getBoundingClientRect().top < innerHeight * 0.35,
        );
        assert(await p.locator('#walk').evaluate((v) => v.paused));
        await p.emulateMedia({ reducedMotion: 'reduce' });
        await p.locator('#rail').waitFor({ state: 'hidden' });
      } else {
        assert(await p.locator('#rail').isHidden());
        assert(!(await p.locator('#demo').evaluate((el) => el.inert)));
        await p.locator('[data-size="S"]').click();
        assert(!loaded(), mode + ' must not download 3D or film');
      }
      assert.equal(await p.locator('#saving').textContent(), '25% off size S');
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
