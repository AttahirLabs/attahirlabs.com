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
        if (route !== '/') assert.ok((await main.innerText()).includes('Complete reviewed filing facts are required.'));
        if (route === '/apps/tariffshield/') {
          assert.ok((await main.innerText()).includes(tariff.scopeNote));
          for (const details of await page.locator('#faq details').all()) {
            await details.locator('summary').click();
            assert.ok(await details.locator('p').isVisible(), 'Native FAQ content must be accessible without JavaScript');
          }
          for (const image of await page.locator('#screenshots img').all()) {
            await image.scrollIntoViewIfNeeded();
            const imageAlt = await image.getAttribute('alt');
            const imageSrc = await image.getAttribute('src');
            assert.ok(tariff.screenshots.some(screen => screen.alt === imageAlt && screen.src === imageSrc));
          }
          assert.ok((await page.locator('#screenshots').innerText()).includes('rendered offline with a fictional quartz slab'));
          assert.ok((await page.locator('.product-shot figcaption').innerText()).includes(tariff.heroScreenshot.caption));
          const plans = await page.locator('.plan-card').allTextContents();
          assert.equal(plans.length, 1);
          assert.match(plans[0], /Free[\s\S]*No subscription charge[\s\S]*Track unlimited variants/);
          assert.doesNotMatch(await main.innerText(), /\$19|\b(?:Standard|Pro)\b|paid[ -]plan|10 (?:SKUs|variants)/i);
          if (artifactDir && [390, 1440].includes(width)) {
            fs.mkdirSync(artifactDir, { recursive: true });
            await page.locator('#screenshots').screenshot({ path: path.join(artifactDir, `filing-facts-gallery-${width}.png`) });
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
    const interactive = await browser.newContext({ javaScriptEnabled: true, reducedMotion: 'reduce' });
    await interactive.route('**/*', localRoute);
    const live = await interactive.newPage();
    const errors = [];
    live.on('pageerror', e => errors.push(e.message));
    const workflowChecks = [];
    for (const width of [320, 390, 768, 1440]) {
      await live.setViewportSize({ width, height: 1000 });
      await live.goto('http://website-fixture.invalid/');
      await live.getByRole('link', { name: 'Explore TariffShield' }).click();
      await live.waitForURL('**/apps/tariffshield/');
      const step = live.getByRole('button', { name: /Open Review filing facts/ });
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
      workflowChecks.push({ width, route: '/apps/tariffshield/', activeStep: 'Review filing facts' });
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ result: 'PASS', staticCases: checks.length, externalNetwork: false, workflowChecks }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
