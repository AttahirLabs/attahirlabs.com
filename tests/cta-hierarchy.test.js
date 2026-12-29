const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { elementsWithAttribute: elements } = require('./helpers/html-elements.cjs');
const { products, unlistedApps } = require('../data/public-apps.json');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const files = execFileSync(process.execPath, ['tools/build-static.mjs', '--list'], {
  cwd: root,
  encoding: 'utf8',
})
  .split('\n')
  .filter((file) => file.endsWith('.html'));
const label = (html) =>
  html
    .replace(/<[^>]*>/g, '')
    .trim()
    .replace(/\s+/g, ' ');
const actionRow = /(?:^|\s)(?:actions|(?:demo|chapter|app|studio|inquiry)-actions|ctas|button-row)(?:\s|$)/;
const installs = (html) =>
  elements(html, 'href').filter((el) => el.tag === 'a' && /^Install\b/.test(label(el.html)));

function verifyInstall(link, product, scene = false) {
  const url = new URL(link.value.replaceAll('&amp;', '&'));
  assert.equal(url.origin + url.pathname, product.listing);
  assert.equal(url.searchParams.get('utm_campaign'), product.slug);
  assert.deepEqual([...url.searchParams.keys()].sort(), [
    'utm_campaign',
    'utm_content',
    'utm_medium',
    'utm_source',
  ]);
  assert.equal(label(link.html), scene ? 'Install on Shopify' : 'Install ' + product.name);
  assert.match(link.opening, /target="_blank"/);
  assert.match(link.opening, /rel="noopener"/);
  if (scene) assert.ok(link.opening.includes('aria-label="Install on Shopify (' + product.name + ')"'));
  return url.searchParams.get('utm_content');
}

let count = 0;
for (const file of files) {
  const html = read(file);
  const header = html.match(/<header class="al-header"[\s\S]*?<\/header>/)?.[0] || '';
  assert.doesNotMatch(header, /\bal-(?:action|project)\b/, file + ' keeps project enquiries in navigation');
  for (const [control] of html.matchAll(/<(a|button)\b[^>]*>[\s\S]*?<\/\1>/gi)) {
    assert.doesNotMatch(label(control), /^Try (?:it|more discounts)$/i, file);
  }
  // Consent choices have equal priority and must remain independent.
  if (file === 'analytics-preferences/index.html') continue;
  for (const row of elements(html, 'class').filter((el) => actionRow.test(el.value))) {
    assert.equal((row.html.match(/<(?:a|button)\b/g) || []).length, 1, file + ' ' + row.value);
    count++;
  }
}

const home = read('index.html');
const directory = read('apps/index.html');
const hero = elements(home, 'id').find((el) => el.value === 'hero');
assert.deepEqual(
  elements(hero.html, 'href').map((el) => el.value),
  ['/apps/'],
);
for (const product of products) {
  const isProduct = (el) => el.value === product.slug;
  const scenes = elements(home, 'data-install').filter(isProduct);
  assert.equal(scenes.length, 2, product.name + ' overview and interactive example');
  for (const scene of scenes) {
    const [link] = installs(scene.html);
    assert.ok(link, product.name);
    verifyInstall(link, product, true);
  }
  for (const page of [home, directory]) {
    const card = elements(page, 'data-app').find(isProduct);
    const links = installs(card.html);
    assert.equal(links.length, 1, product.name);
    verifyInstall(links[0], product);
    assert.ok(
      elements(card.html, 'href').some(
        (el) => el.value === '/apps/' + product.slug + '/' && label(el.html) === product.name,
      ),
    );
  }
  const page = read('apps/' + product.slug + '/index.html');
  const sections = elements(page, 'id');
  const closing = sections.find((el) => el.value === 'next').html;
  assert.equal(elements(closing, 'href').length, 1, product.name + ' closes with a single install');
  assert.equal(verifyInstall(installs(closing)[0], product), 'app_page_footer');
  assert.ok(sections.find((el) => el.value === 'faq').html.includes('href="mailto:support@attahirlabs.com"'));
  const footer = page.split('<footer class="al-footer">')[1];
  assert.ok(footer.includes('href="/privacy#' + product.slug + '"') && footer.includes('href="/terms"'));
  assert.deepEqual(
    installs(page).map((link) => verifyInstall(link, product)),
    ['app_page_hero', 'app_page_cta', 'app_page_footer'],
  );
}
for (const page of ['stockclearance/mark-down-one-shirt-size', 'shelflife/which-lot-to-pick-first']) {
  const links = installs(read('apps/' + page + '/index.html'));
  assert.equal(links.length, 1, page);
  verifyInstall(
    links[0],
    products.find((p) => page.startsWith(p.slug + '/')),
  );
}
const brief = elements(read('web-design/index.html'), 'id').find((el) => el.value === 'shopify-setup-brief');
assert.deepEqual(
  elements(brief.html, 'class')
    .filter((el) => el.value === 'al-action')
    .map((el) => label(el.html)),
  ['Discuss a Shopify setup'],
);
assert.match(brief.html, /href="\/web-design\/shopify-store-setup-brief\.txt" download/);
for (const product of unlistedApps) {
  const page = read(product.path.slice(1) + 'index.html');
  assert.equal(installs(page).length, 0);
  assert.match(page, /href="#notify">Get notified at launch<\/a>/);
}
console.log(
  'Verified one action in ' + count + ' action rows and direct installation across published apps.',
);
