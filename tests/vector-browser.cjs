// Run on the explicit local build only. Skip the third-party checker handoff
// and test canonical URLs rather than loading stale redirect shells as articles.
const { readFileSync, readdirSync, mkdirSync } = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const assert = require('node:assert/strict');
const { arrowGlyph } = require('./helpers/cta-icons.cjs');
const engine = process.env.ENGINE || 'chromium';
const base = 'http://127.0.0.1:' + (process.env.SITE_TEST_PORT || 8891);
const root = path.join(__dirname, '..', '_site');
const routes = readdirSync(root, { recursive: true })
  .filter(
    (name) =>
      name.endsWith('.html') && !/http-equiv=["']refresh/i.test(readFileSync(path.join(root, name), 'utf8')),
  )
  .map((name) => '/' + name.replace(/(?:index)?\.html$/, ''));
const widths = (process.env.WIDTHS || '320,390,768,1024,1440').split(',').map(Number);
const shots = process.env.QA_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
(async () => {
  const browser = await pw[engine].launch({
    headless: true,
    ...(engine === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  const faults = [];
  let count = 0;
  try {
    async function context(js) {
      const ctx = await browser.newContext({
        javaScriptEnabled: js,
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
      });
      await ctx.addInitScript(() => {
        window.ATTAHIR_ANALYTICS_DISABLED = true;
      });
      await ctx.route('**/*', (route) => {
        const req = route.request(),
          url = req.url();
        if (req.method() === 'GET' && (url.startsWith(base + '/') || url.startsWith('blob:' + base + '/')))
          return route.continue();
        faults.push(req.method() + ' ' + url);
        return route.abort();
      });
      return ctx;
    }
    async function verify(ctx, width, route, js) {
      const p = await ctx.newPage();
      const tag = [engine, route, width, js ? 'JS' : 'no-JS'].join(' ');
      p.setDefaultTimeout(15000);
      p.on('pageerror', (e) => faults.push(tag + ' ' + e.message));
      p.on('response', (r) => {
        if (r.status() >= 400 && !(r.status() === 404 && route === '/404' && r.url() === base + '/404'))
          faults.push(tag + ' ' + r.url());
      });
      try {
        await p.setViewportSize({ width, height: width < 440 ? 844 : 950 });
        await p.goto(base + route);
        const results = await p.evaluate(async (arrow) => {
          await document.fonts.ready;
          const images = await Promise.all(
            [...document.images].map(async (img) => {
              img.loading = 'eager';
              try {
                await img.decode();
              } catch {}
              return !img.naturalWidth ? img.currentSrc || img.src : '';
            }),
          );
          // Include generated controls, accessible labels and CSS decorations.
          const arrows = [];
          const selector =
            'a, button, summary, [role="button"], input[type="submit"], input[type="button"], .table-hint';
          for (const control of document.querySelectorAll(selector)) {
            const label = [control.textContent, control.getAttribute('aria-label'), control.title];
            if (control.tagName === 'INPUT') label.push(control.value);
            for (const item of [control, ...control.querySelectorAll('*')]) {
              label.push(
                getComputedStyle(item, '::before').content,
                getComputedStyle(item, '::after').content,
              );
            }
            if (label.some((value) => arrow.test(value))) arrows.push(control.outerHTML.slice(0, 160));
          }
          const broken = images.filter(Boolean);
          const locators = [
            'main',
            'h1',
            'header.al-header',
            'footer.al-footer',
            'nav[aria-label="Main navigation"]',
          ];
          const missing = locators.filter((sel) => document.querySelectorAll(sel).length !== 1);
          const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
          const repeats = ids.filter((id, n) => ids.indexOf(id) !== n);
          return {
            overflow: document.documentElement.scrollWidth > innerWidth + 1,
            arrows,
            broken,
            missing,
            repeats,
          };
        }, arrowGlyph);
        if (
          results.overflow ||
          results.arrows.length ||
          results.broken.length ||
          results.missing.length ||
          results.repeats.length
        )
          faults.push(tag + ' ' + JSON.stringify(results));
        if (route === '/' && (await p.locator('#route.is-tour').isVisible()))
          faults.push(tag + ' reduced-motion tour must be hidden');
        if (!js) {
          if (route === '/apps/shelflife/') assert.equal(await p.locator('[data-panel]:visible').count(), 4);
          if (route === '/blog/')
            assert.deepEqual(
              new Set(
                await p
                  .locator('.guide-tile:visible,.journal-pick:visible')
                  .evaluateAll((tiles) => tiles.map((a) => a.pathname)),
              ),
              new Set(
                Object.keys(require('../data/guide-index.json').guides).map((slug) => '/blog/' + slug + '/'),
              ),
            );
          if (route.endsWith('landed-cost/')) {
            assert(await p.locator('[data-paper]').isVisible());
            assert(await p.locator('.sheet-fields').isHidden());
          }
          if (route === '/') {
            assert(await p.locator('#demo [data-continue]').isVisible());
            assert.equal(await p.locator('#stage [data-install] a:visible').count(), 4);
          }
        }
        if (shots && js)
          await p.screenshot({
            path: path.join(shots, (route.slice(1).replaceAll('/', '-') || 'home-') + width + '.jpg'),
            fullPage: true,
            quality: 85,
          });
        count++;
      } catch (error) {
        faults.push(tag + ' ' + error.message);
      } finally {
        await p.close();
      }
    }
    const jobs = widths.flatMap((width) => routes.map((route) => ({ width, route })));
    async function worker() {
      const ctx = await context(true);
      let job;
      while ((job = jobs.shift())) await verify(ctx, job.width, job.route, true);
      await ctx.close();
    }
    await Promise.all([worker(), worker(), worker()]);
    const off = await context(false);
    for (const width of [375, 1380])
      for (const route of [
        '/',
        '/apps/shelflife/',
        '/blog/',
        '/blog/how-to-calculate-landed-cost/',
        '/shipping/',
        '/web-design/start/',
      ])
        await verify(off, width, route, false);
    await off.close();
    assert.deepEqual(faults, []);
    console.log(engine + ' ' + count + ' static and enhanced route checks passed');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
