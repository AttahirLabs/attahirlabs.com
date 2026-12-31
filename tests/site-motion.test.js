// Check rendered pages and their active styles, including generated article cards.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const files = new Set(
  execFileSync(process.execPath, ['tools/build-static.mjs', '--list'], { cwd: root, encoding: 'utf8' })
    .trim()
    .split('\n'),
);
const { products, unlistedApps } = require('../data/public-apps.json');
const slugs = [...products.map((p) => p.slug), ...unlistedApps.map((p) => p.path.split('/')[2])];
const { hasArrow } = require('./helpers/cta-icons.cjs');
for (const icon of [
  '↗︎',
  '➡️',
  '⬇️',
  '👉',
  '&rarr;',
  '&#8599;',
  '&#x27a1;&#xfe0f;',
  '\\2192',
  '<use href="#refresh"/>',
  '<i class="icon-arrow-up">',
])
  assert.ok(hasArrow(icon), icon);
const controlsIn = /<(a|button|summary)\b[^>]*>[\s\S]*?<\/\1>/gi;
// Older page generators can also supply links to the shared shell.
for (const source of [
  'data/cinematic-journey.inc',
  'tools/studio-components.mjs',
  'tools/publish-tariff-activity-20260817.mjs',
  'tools/rebuild-tariff-authority-pages.mjs',
]) {
  assert.ok(!hasArrow(read(source)), source + ' contains a decorative arrow');
}
const styles = new Set();
let pages = 0;
let controls = 0;
for (const page of files) {
  if (!page.endsWith('.html')) continue;
  pages++;
  const html = read(page);
  for (const [control] of html.matchAll(controlsIn)) {
    assert.ok(!hasArrow(control), page + ' has an arrow on a control: ' + control.slice(0, 160));
    controls++;
  }
  if (html.includes('data-view="redirect"')) continue;
  assert.match(
    html,
    /<style data-navigation-motion>@media\(prefers-reduced-motion:no-preference\)\{@view-transition\{navigation:auto;/,
    page,
  );
  assert.match(
    html,
    /<script defer blocking="render" src="\/assets\/district\/site\.js\?v=[^"]+"><\/script>/,
    page,
  );
  for (const [, sheet] of html.matchAll(/<link\b[^>]*href="\/([^"]+?\.css)\b/g)) styles.add(sheet);
}
for (const sheet of styles) {
  // Keep direction meaningful in the price-history diagram, outside any control.
  const css = read(sheet).replace(/\.trail div \+ div::before\s*{[^}]*}/g, '');
  for (const [value] of css.matchAll(/\bcontent\s*:\s*[^;}]+/gi))
    assert.ok(!hasArrow(value), sheet + ' ' + value);
}
const rooms = new Set();
const productStyles = read('assets/district/product.css');
for (const slug of slugs) {
  const page = read('apps/' + slug + '/index.html');
  const prop = 'assets/district/products/' + slug + '.webp';
  const scene = page.match(/<div class="exhibit" aria-hidden="true"><img [^>]+>/g) || [];
  assert.equal(scene.length, 1, slug);
  assert.ok(scene[0].includes('src="/' + prop + '"') && files.has(prop), slug);
  assert.match(scene[0], /width="900" height="600" alt="" loading="lazy" decoding="async"/, slug);
  const rule = productStyles.split("[data-product='" + slug + "'] {")[1]?.split('}')[0];
  const room = rule?.match(/--shop:\s*url\('\/([^']+)'\)/)?.[1];
  assert.ok(files.has(room), slug + ' scene has a local background');
  rooms.add(room);
}
assert.equal(rooms.size, slugs.length, 'each app has its own setting');
assert.equal(
  (read('index.html').match(/data-chapter=/g) || []).length,
  products.length,
  'only published apps in tour',
);
console.log(
  'Motion and arrow-free controls checked on',
  pages,
  'pages,',
  controls,
  'controls and',
  slugs.length,
  'app scenes.',
);
