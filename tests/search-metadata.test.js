// Check the actual public inventory, including editorial pages, aliases and HTML files
// served at extensionless URLs by Cloudflare Pages. No browser or network required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const read = (file) => fs.readFileSync(file, 'utf8');
const root = 'https://attahirlabs.com';
const list = execFileSync(process.execPath, ['tools/build-static.mjs', '--list'], { encoding: 'utf8' })
  .trim()
  .split('\n');
const routes = new Set(
  list
    .filter((file) => file.endsWith('.html'))
    .map(
      (file) =>
        '/' +
        file.replace(/(?:^|\/)index\.html$/, (c) => (c.startsWith('/') ? '/' : '')).replace(/\.html$/, ''),
    ),
);
const redirects = new Map(
  read('_redirects')
    .split('\n')
    .filter((line) => line.startsWith('/'))
    .map((line) => line.split(/\s+/)),
);
const sitemap = read('sitemap.xml');
const urls = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
const inMap = new Map(
  urls.map((block) => [block.match(/<loc>([^<]+)<\/loc>/)[1], block.match(/<lastmod>([^<]+)<\/lastmod>/)[1]]),
);
const guides = JSON.parse(read('data/guide-index.json')).guides;
const products = JSON.parse(read('data/public-apps.json')).products;
assert.equal(inMap.size, urls.length, 'Duplicate sitemap entries');
assert(read('robots.txt').includes('Sitemap: ' + root + '/sitemap.xml'));
const titles = new Set(),
  descriptions = new Set(),
  canonicals = new Set(),
  articles = new Set();
const unique = (set, s, file) => {
  assert(s?.trim().length > 0, file + ' needs a value');
  assert(!set.has(s), file + ' duplicate ' + s);
  set.add(s);
};
const publishedAsset = (url) => {
  const u = new URL(url);
  assert.equal(u.origin, root, url);
  assert(list.includes(u.pathname.slice(1)), url + ' must be in the build');
};
for (const route of routes) {
  const file = route.slice(1) + (route.endsWith('/') ? 'index.html' : '.html');
  const html = read(file);
  const all = (re) => Array.from(html.matchAll(re), (m) => m[1]);
  const one = (re) => {
    const matches = all(re);
    assert.equal(matches.length, 1, file + ' needs exactly one ' + re);
    assert(matches[0]?.trim(), file + ' empty ' + re);
    return matches[0];
  };
  const url = root + route;
  const hidden =
    redirects.has(route) || ['/analytics-preferences/', '/tools/access-checker/', '/404'].includes(route);
  assert.equal(/<meta name="robots" content="[^"]*noindex/i.test(html), hidden, url + ' robots');
  assert.equal(inMap.has(url), !hidden, url + ' sitemap');
  const canonical = () => one(/<link rel="canonical" href="([^"]+)"/g);
  if (hidden) {
    if (redirects.has(route)) {
      assert.equal(canonical(), root + redirects.get(route));
      assert(inMap.has(canonical()), url + ' alias target');
    }
    continue;
  }
  assert.match(html, /<html[^>]+lang="en"/);
  assert.equal(canonical(), url);
  unique(canonicals, url, file);
  unique(titles, one(/<title>([^<]+)<\/title>/g), file);
  one(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g);
  const meta = (prop) => one(new RegExp('<meta (?:name|property)="' + prop + '" content="([^"]+)"', 'g'));
  const desc = meta('description');
  unique(descriptions, desc, file);
  assert.equal(meta('og:url'), url);
  assert.equal(meta('og:description'), desc);
  assert.equal(meta('twitter:description'), desc);
  assert.equal(meta('og:image'), meta('twitter:image'));
  publishedAsset(meta('og:image'));
  meta('og:image:alt');
  meta('twitter:image:alt');
  meta('og:title');
  meta('twitter:title');
  const schema = all(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((raw) =>
    JSON.parse(raw),
  );
  const find = (type) => schema.find((item) => item['@type'] === type);
  for (const type of [
    'WebSite',
    'CollectionPage',
    'Article',
    'FAQPage',
    'BreadcrumbList',
    'VideoObject',
    'SoftwareApplication',
  ]) {
    assert(schema.filter((item) => item['@type'] === type).length <= 1, url + ' duplicate ' + type);
  }
  if (route === '/blog/') {
    const items = find('CollectionPage').mainEntity.itemListElement;
    assert.equal(items.length, Object.keys(guides).length);
    assert.deepEqual(
      new Set(items.map((item) => item.url)),
      new Set(Object.keys(guides).map((slug) => root + '/blog/' + slug + '/')),
    );
  }
  assert(
    schema.some((item) => item.url === url || item.mainEntityOfPage === url),
    url + ' canonical entity',
  );
  if (route !== '/') {
    const crumbs = find('BreadcrumbList').itemListElement;
    assert.equal(crumbs[0].item, root + '/');
    assert.equal(crumbs.at(-1).item, url);
    crumbs.forEach(({ position, item, name }, idx) => {
      assert.equal(position, idx + 1);
      assert(inMap.has(item), item + ' breadcrumb');
      assert(name.trim());
    });
  }
  const article = route.match(/^\/blog\/([^/]+)\/$/);
  if (article) {
    const slug = article[1],
      guide = guides[slug],
      node = find('Article');
    unique(articles, slug, file);
    assert.equal(node.headline, guide.title);
    assert.equal(node.datePublished, guide.published);
    assert.equal(node.dateModified, guide.modified);
    assert.equal(node.dateModified, inMap.get(url));
    assert(node.datePublished <= node.dateModified);
    assert(html.includes('datetime="' + node.datePublished + '"'));
    assert(html.includes('datetime="' + node.dateModified + '"'));
    assert.equal(node.author.name, 'Attahir Labs');
    publishedAsset(node.image);
    assert(html.includes('id="sources"'), url + ' citations');
    assert(html.includes('id="quick-answer"'), url + ' visible introduction');
    const body = one(/<!-- guide-body -->([\s\S]+)<!-- \/guide-body -->/g);
    for (const heading of body.matchAll(/<h2 id="([^"]+)"/g)) {
      if (!['disclaimer'].includes(heading[1]))
        assert(html.includes('href="#' + heading[1] + '"'), url + ' unlinked heading ' + heading[1]);
    }
    const visible = (value) =>
      value
        .replace(/<sup class="citation">[\s\S]*?<\/sup>/g, '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\s+([.,!?:;])/g, '$1')
        .trim()
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
    const qs = all(/<div class="faq-q">([\s\S]*?)<\/div>/g);
    const answers = all(/<div class="faq-a">([\s\S]*?)<\/div>/g);
    const faq = find('FAQPage')?.mainEntity ?? [];
    assert.deepEqual(
      faq.map((q) => q.name),
      qs.map(visible),
      url + ' FAQ questions must be visible',
    );
    assert.deepEqual(
      faq.map((q) => q.acceptedAnswer.text),
      answers.map(visible),
      url + ' FAQ answers must match text',
    );
    const sheet = body.includes('id="worksheet"');
    assert.equal(
      sheet,
      html.includes('/assets/district/worksheet.js'),
      url + ' only load worksheet JS where needed',
    );
    if (sheet) {
      assert.match(body, /<p data-paper>[^<]+<\/p>/, url + ' worked example without JS');
      assert(body.includes('role="status"'), url + ' announce results');
    }
  } else if (find('VideoObject')) {
    const video = find('VideoObject');
    publishedAsset(video.contentUrl);
    assert(html.includes('<track '), url + ' captions');
  } else if (/^\/apps\/[^/]+\/$/.test(route)) {
    const product = products.find((p) => route === '/apps/' + p.slug + '/');
    const software = find('SoftwareApplication');
    assert.equal(Boolean(software), Boolean(product), url + ' listing status');
    if (product) {
      assert.equal(software.name, product.listingName);
      for (const offer of [software.offers].flat()) {
        assert.equal(offer.url, product.listing);
        assert(html.includes('href="' + offer.url), url + ' offer requires a matching install action');
      }
    }
  }
}
assert.deepEqual(canonicals, new Set(inMap.keys()));
assert.deepEqual(articles, new Set(Object.keys(guides)));
console.log(
  'Search metadata, discoverability and primary entities verified on ' +
    routes.size +
    ' pages, ' +
    articles.size +
    ' guides, ' +
    canonicals.size +
    ' indexable URLs.',
);
