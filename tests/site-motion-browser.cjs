// Use only the built local site. No trackers, app installs or form submissions.
const assert = require('node:assert/strict');
const { hasArrow } = require('./helpers/cta-icons.cjs');
const { products, unlistedApps } = require('../data/public-apps.json');
const routes = [...products.map((p) => '/apps/' + p.slug + '/'), ...unlistedApps.map((p) => p.path)];
const engine = process.env.ENGINE || 'chromium';
const site = 'http://127.0.0.1:' + (process.env.SITE_TEST_PORT || 8891);
const errors = [];

async function open(browser, width, fallback = false) {
  const page = await browser.newPage({
    viewport: { width, height: width < 600 ? 844 : 900 },
    isMobile: width < 600,
    hasTouch: width < 600,
    serviceWorkers: 'block',
    reducedMotion: 'no-preference',
  });
  page.setDefaultTimeout(6500);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.route('**/*', async (route) => {
    const req = route.request();
    if (req.method() === 'GET' && req.url().startsWith('blob:' + site + '/')) return route.continue();
    if (req.method() !== 'GET' || !req.url().startsWith(site + '/')) {
      errors.push(req.method() + ' ' + req.url());
      return route.abort();
    }
    // Exercise the legacy code path even in browsers with view timelines.
    if (fallback && (req.resourceType() === 'document' || req.url().includes('/district/product.css'))) {
      const response = await route.fetch();
      const body = (await response.text())
        .replace('navigation:auto;', 'navigation:none;')
        .replace('@supports (view-timeline: --room block)', '@supports (unknown-motion-feature: none)');
      return route.fulfill({ response, body });
    }
    return route.continue();
  });
  await page.addInitScript(() => {
    window.ATTAHIR_ANALYTICS_DISABLED = true;
    addEventListener('onpagereveal' in window ? 'pagereveal' : 'pageshow', (event) => {
      const vt = event.viewTransition;
      const read = () => {
        window.arrival = {
          native: !!vt,
          direction: document.documentElement.dataset.arrival,
          animations: document
            .getAnimations()
            .map((a) => a.animationName)
            .filter(Boolean),
          fallback: !!document
            .querySelector('main')
            ?.getAnimations()
            .some((a) => a.effect.getKeyframes().some((frame) => frame.translate)),
          scroll: scrollY,
        };
      };
      if (vt) vt.ready.then(read, (e) => (window.arrival = { error: e.name }));
      else requestAnimationFrame(() => requestAnimationFrame(read));
    });
  });
  return page;
}

async function measure(page, stage, position) {
  return page.evaluate(
    async ([stage, value]) => {
      const scene = document.querySelector(stage === 'hero' ? '.product-hero,.sc .top' : '.exhibit');
      const top = scene.getBoundingClientRect().top + scrollY;
      scrollTo({ top: stage === 'hero' ? value : top - innerHeight * value, behavior: 'instant' });
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      const y = (el, layer) => new DOMMatrixReadOnly(getComputedStyle(el, layer).transform).m42;
      const item = scene.querySelector('img');
      const text = document.querySelector('.scene-intro h2');
      return {
        room: y(scene, '::before'),
        front: y(scene, '::after'),
        item: y(item),
        active: scene.hasAttribute('data-depth'),
        overflow: document.documentElement.scrollWidth - innerWidth,
        location: text.getBoundingClientRect().top + scrollY,
        product: stage === 'detail' ? item.naturalWidth : 0,
      };
    },
    [stage, position],
  );
}
async function checkDepth(page, route, fallback) {
  await page.goto(site + route);
  await page.evaluate(() => document.fonts.ready);
  const initial = await measure(page, 'hero', 0);
  const mid = await measure(page, 'hero', 340);
  if (fallback) assert(mid.active, route);
  assert(mid.room > initial.room + 15 && mid.front < initial.front - 5, route + ' room and light diverge');
  await page.locator('.exhibit img').evaluate((el) => {
    el.loading = 'eager';
    return el.decode();
  });
  const start = await measure(page, 'detail', 0.7);
  const end = await measure(page, 'detail', 0.16);
  const back = await measure(page, 'detail', 0.7);
  assert.equal(start.product, 900, route);
  assert(start.overflow <= 1 && initial.overflow <= 1, route + ' fits');
  assert(end.room > start.room + 10 && start.item > end.item + 2, route + ' visible depth');
  assert(Math.abs(start.front - start.item) < 0.15, route + ' counter and item stay together');
  assert(
    Math.abs(start.room - back.room) < 0.5 && Math.abs(start.item - back.item) < 0.5,
    route + ' reversible',
  );
  assert(Math.abs(start.location - end.location) < 1, route + ' text stays in flow');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const still = await measure(page, 'detail', 0.25);
  const stillHero = await measure(page, 'hero', 240);
  assert.deepEqual(
    [still.room, still.front, still.item, stillHero.room, stillHero.front, still.active],
    [0, 0, 0, 0, 0, false],
    route + ' reduced motion',
  );
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}

async function navigate(page, action, expected, mode) {
  await Promise.all([page.waitForEvent('framenavigated'), action()]);
  await page.waitForLoadState('load');
  assert.equal(page.url(), site + expected);
  await page.waitForFunction(() => window.arrival);
  const result = await page.evaluate(() => window.arrival);
  assert(!result.error, expected + ' ' + result.error);
  if (mode === 'reduce') {
    assert(!result.native && !result.fallback, expected + ' reduced navigation');
  } else if (mode === 'fallback' || !result.native) {
    assert(result.fallback, expected + ' fallback');
  } else {
    assert.equal(result.direction, mode, expected);
    assert(
      result.animations.includes(mode === 'back' ? 'page-back-in' : 'page-in'),
      expected + ' directional arrival',
    );
    await page.waitForFunction(() => !document.documentElement.dataset.arrival);
  }
  if (expected.endsWith('#calculator')) {
    assert(result.scroll > 0, 'calculator present on the first frame');
    assert.equal(result.scroll, await page.evaluate(() => scrollY), 'no late scroll on entry');
  }
}

async function checkControls(page, touch) {
  await page.goto(site + '/apps/shelflife/');
  const option = page.locator('[data-option="6"]');
  if (touch) {
    await option.tap();
    await page.locator('[data-menu-toggle]').tap();
    assert(await page.locator('#site-menu a[href="/blog/"]').isVisible());
    await page.locator('[data-menu-toggle]').tap();
  } else {
    const link = page.locator('.hero-copy .al-action');
    await link.hover({ position: { x: 13, y: 17 } });
    await page.waitForFunction(() => {
      const a = document.querySelector('.hero-copy .al-action');
      return (
        Math.abs(parseInt(a.style.getPropertyValue('--light-x')) - 13) < 2 &&
        Number(getComputedStyle(a, '::before').opacity) > 0.9
      );
    });
    const hovered = await link.evaluate((a) =>
      [a.outerHTML, getComputedStyle(a, '::before').content, getComputedStyle(a, '::after').content].join(' '),
    );
    assert.ok(!hasArrow(hovered), 'hover should keep the install label free of arrows');
    await link.hover({ position: { x: 67, y: 17 } });
    await page.waitForFunction(
      () => parseInt(document.querySelector('.hero-copy .al-action').style.getPropertyValue('--light-x')) > 63,
    );
    await page.mouse.down();
    await page.waitForFunction(
      () => Number(getComputedStyle(document.querySelector('.hero-copy .al-action')).scale) < 0.99,
    );
    await page.mouse.move(1, 1);
    await page.mouse.up();
    assert.equal(await link.evaluate((a) => a.style.getPropertyValue('--light-x')), '');
    await option.focus();
    await page.keyboard.press('Space');
    assert(
      await option.evaluate(
        (b) => b.matches(':focus-visible') && getComputedStyle(b).outlineStyle !== 'none',
      ),
    );
  }
  assert.equal(await option.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('[data-pick-a]').innerText(), 'Pick 6');
  const summary = page.locator('#faq summary').first();
  if (touch) await summary.tap();
  else await summary.press('Enter');
  assert(await summary.evaluate((s) => s.parentElement.open));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const link = page.locator('.hero-copy .al-action');
  if (!touch) await link.hover();
  assert(
    await link.evaluate(
      (a) => !a.style.getPropertyValue('--light-x') && getComputedStyle(a).transitionDuration === '0s',
    ),
  );
}

(async () => {
  const browser = await require('playwright')[engine].launch({
    ...(engine === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  try {
    for (const width of [1440, 390]) {
      const page = await open(browser, width);
      for (const route of routes) await checkDepth(page, route, false);
      await checkControls(page, width === 390);
      await page.close();
      console.log(engine, width, 'all product scenes, controls, reduced motion passed');
    }
    const page = await open(browser, 1280);
    await page.goto(site + '/apps/');
    await navigate(page, () => page.locator('#site-menu a[href="/tools/"]').click(), '/tools/', 'forward');
    await navigate(
      page,
      () => page.locator('main a[href="/apps/stockclearance/#calculator"]').click(),
      '/apps/stockclearance/#calculator',
      'forward',
    );
    await navigate(page, () => page.goBack(), '/tools/', 'back');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await navigate(page, () => page.locator('#site-menu a[href="/web-design/start/"]').click(), '/web-design/start/', 'reduce');
    await page.close();

    const legacy = await open(browser, 1280, true);
    await checkDepth(legacy, '/apps/shelflife/', true);
    await navigate(legacy, () => legacy.locator('#site-menu a[href="/blog/"]').click(), '/blog/', 'fallback');
    await legacy.close();
    assert.deepEqual(errors, []);
    console.log(engine, 'forward, deep link, Back, reduced and fallback transitions passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
