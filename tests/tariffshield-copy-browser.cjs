// Repository-only render checks: no live store, provider, or external network requests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const artifactDir = process.env.QA_ARTIFACT_DIR;
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data/public-apps.json'), 'utf8'));
const tariff = catalog.products.find(p => p.slug === 'tariffshield');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  try {
    const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' });
    const localRoute = async route => {
      const url = new URL(route.request().url());
      if (url.hostname !== 'website-fixture.invalid' || url.pathname === '/assets/analytics.js') return route.abort();
      let relative = decodeURIComponent(url.pathname).replace(/^\//, '');
      if (!relative || relative.endsWith('/')) relative += 'index.html';
      const file = path.resolve(root, relative);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: 'Missing local fixture' });
      let body = fs.readFileSync(file);
      if (path.extname(file) === '.html') body = Buffer.from(body.toString().replace('</head>', '<style>html{scroll-behavior:auto!important}*,*::before,*::after{animation:none!important;transition:none!important}</style></head>'));
      const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
      await route.fulfill({ status: 200, contentType: types[path.extname(file)] || 'application/octet-stream', body });
    };
    await context.route('**/*', localRoute);
    const page = await context.newPage();
    const checks = [];
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of ['/', '/apps/', '/apps/tariffshield/']) {
        const response = await page.goto('http://website-fixture.invalid' + route);
        assert.equal(response.status(), 200);
        const main = route === '/apps/tariffshield/' ? page.locator('main') : page.locator('[data-app="tariffshield"]');
        await main.scrollIntoViewIfNeeded();
        const expectedSummary = route === '/' ? tariff.homeSummary : route === '/apps/' ? tariff.summary : tariff.headline;
        assert.ok((await main.innerText()).includes(expectedSummary), `Missing scope on ${route} at ${width}px`);
        if (route !== '/apps/tariffshield/') assert.doesNotMatch(await main.innerText(), /quartz|HTSUS|filing facts/i);
        else {
          assert.ok((await main.innerText()).includes('Complete reviewed filing facts are required.'));
          assert.doesNotMatch(await page.locator('.product-hero').innerText(), /quartz|slab|HTSUS/i);
          assert.match(await page.locator('#estimates').innerText(), /quartz surface imports/);
          assert.equal(await page.locator('[data-profit]').innerText(), '$28');
          assert.equal(await page.locator('[data-margin]').innerText(), '35%');
          assert.match(await page.locator('.sandbox-answer').innerText(), /\$12 import charge.*\$86\.67.*40%/);
        }
        if (route === '/apps/tariffshield/') {
          assert.ok((await main.innerText()).includes(tariff.scopeNote));
          for (const details of await page.locator('#faq details').all()) {
            await details.locator('summary').click();
            assert.ok(await details.locator('p').isVisible(), 'Native FAQ content must be accessible without JavaScript');
          }
          // The decorative product is separate from the two real screenshots.
          const gallery = page.locator('#screenshots');
          const prop = gallery.locator('.exhibit[aria-hidden="true"] img');
          assert.equal(await prop.getAttribute('alt'), '');
          assert.equal(await prop.getAttribute('src'), '/assets/district/products/tariffshield.webp');
          assert.equal(await gallery.locator('img').count(), tariff.screenshots.length + 1);
          const screens = await gallery.locator('figure a img').all();
          assert.equal(screens.length, tariff.screenshots.length);
          for (const [i, image] of screens.entries()) {
            await image.scrollIntoViewIfNeeded();
            assert.equal(await image.getAttribute('alt'), tariff.screenshots[i].alt);
            assert.equal(await image.getAttribute('src'), tariff.screenshots[i].src);
          }
          assert.ok((await page.locator('#screenshots').innerText()).includes('rendered offline with fictional products'));
          assert.ok((await page.locator('.product-shot figcaption').innerText()).includes(tariff.heroScreenshot.caption));
          const plans = await page.locator('.plan-card').allTextContents();
          assert.equal(plans.length, 1);
          assert.match(plans[0], /Free[\s\S]*No subscription charge[\s\S]*Track unlimited variants/);
          assert.doesNotMatch(await main.innerText(), /\$19|\b(?:Standard|Pro)\b|paid[ -]plan|10 (?:SKUs|variants)/i);
          if (artifactDir && [390, 1440].includes(width)) {
            fs.mkdirSync(artifactDir, { recursive: true });
            await page.locator('#screenshots').screenshot({ path: path.join(artifactDir, `quotes-gallery-${width}.png`) });
            // Capture a fresh initial viewport; an element taller than the viewport
            // otherwise moves the sticky navigation over the stitched screenshot.
            await page.goto('http://website-fixture.invalid' + route);
            await page.screenshot({ path: path.join(artifactDir, `product-hero-${width}.png`) });
          }
        }
        const geometry = await page.evaluate(() => ({
          viewport: innerWidth, documentWidth: document.documentElement.scrollWidth,
          headings: document.querySelectorAll('h1').length,
          broken: [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'))
        }));
        assert.equal(geometry.headings, 1);
        assert.ok(geometry.documentWidth <= width + 1, JSON.stringify({ route, width, ...geometry }));
        assert.deepEqual(geometry.broken, []);
        checks.push({ route, width, ...geometry });
      }
    }
    const interactive = await browser.newContext({ javaScriptEnabled: true, reducedMotion: 'no-preference' });
    await interactive.route('**/*', localRoute);
    const live = await interactive.newPage();
    const errors = [];
    live.on('pageerror', e => errors.push(e.message));
    const workflowChecks = [];
    for (const width of [320, 390, 768, 1440]) {
      await live.setViewportSize({ width, height: 1000 });
      await live.goto('http://website-fixture.invalid/');
      // The tour and catalogue both link here. Playwright includes inert content
      // in its role locator, so check the browser's own focus behavior too.
      const chapter = live.locator('[data-chapter="tariffshield"]');
      if (await live.locator('#route').evaluate(node => node.classList.contains('is-tour'))) {
        const hidden = await chapter.evaluate((node) => {
          const link = node.querySelector('a');
          link.focus({ preventScroll: true });
          return node.inert && getComputedStyle(node).opacity === '0' && document.activeElement !== link;
        });
        assert(hidden, 'The offscreen chapter must stay out of the tab order');
      }
      const card = live.locator('[data-app="tariffshield"]');
      await card.getByRole('link', { name: 'Explore TariffShield', exact: true }).click();
      await live.waitForURL('**/apps/tariffshield/');
      const toggles = live.locator('.sandbox-choice');
      // Check the first paint of both states before any transition has time to finish.
      const visible = await toggles.evaluate((group) => {
        const buttons = [...group.querySelectorAll('[data-option]')];
        for (const value of ['8', '16', '12']) {
          buttons.find((b) => b.dataset.option === value).click();
          for (const b of buttons) {
            const style = getComputedStyle(b);
            if (style.color === style.backgroundColor || b.getAnimations().some(a => a.transitionProperty === 'background-color')) return false;
          }
        }
        return true;
      });
      assert(visible, 'Quote amounts should remain legible as the selection changes');
      const step = live.getByRole('button', { name: /Review proposed prices/ });
      await step.focus();
      await live.keyboard.press('Enter');
      assert.equal(await step.getAttribute('aria-pressed'), 'true');
      const panel = live.locator('#demo-panel-1');
      assert.ok(await panel.isVisible());
      assert.equal(await panel.locator('img').getAttribute('src'), tariff.screenshots[1].src);
      const gallery = live.locator('#screenshots');
      for (const screen of tariff.screenshots) {
        const link = gallery.locator('a').filter({ has: live.getByAltText(screen.alt, { exact: true }) });
        assert.equal(await link.getAttribute('href'), screen.src);
      }
      workflowChecks.push({ width, route: '/apps/tariffshield/', activeStep: 'Review proposed prices' });
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ result: 'PASS', staticCases: checks.length, externalNetwork: false, workflowChecks }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
