// Update the guide library, article framing, metadata and calls to action from one inventory.
// Body copy (between the two guide-body comments) stays in the article HTML.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withWorksheet, sourceBody } from './guide-worksheets.mjs';
import { action } from './blog-actions.mjs';
import { applyCinematic } from './cinematic-components.mjs';
import { escapeHTML as esc } from './design-components.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { categories, featured, guides } = JSON.parse(
  fs.readFileSync(path.join(root, 'data/guide-index.json')),
);
const write = process.argv.includes('--write');
const base = 'https://attahirlabs.com';
const mark = { open: '<!-- guide-body -->', close: '<!-- /guide-body -->' };
const organization = {
  '@type': 'Organization',
  '@id': base + '/#organization',
  name: 'Attahir Labs',
  url: base + '/',
  logo: { '@type': 'ImageObject', url: base + '/icon-512.png' },
};
const guidePath = (slug) => '/blog/' + slug + '/';
const photo = (item, size = 'read') => '/assets/blog/' + item.image + '/' + size + '.webp';
const date = (iso, short = false) =>
  new Intl.DateTimeFormat('en-US', {
    month: short ? 'short' : 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));
const changed = [];
const slugList = Object.keys(guides);
const plain = (s) =>
  s
    .replace(/<sup class="citation">[\s\S]*?<\/sup>/g, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim()
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const schema = (data) =>
  '<script type="application/ld+json">' +
  JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll('<', '\\u003c') +
  '</script>';
const boardTitle = 'Shopify guides for store owners';
function breadcrumbs(item, url) {
  return schema({
    '@type': 'BreadcrumbList',
    itemListElement: [
      ['Attahir Labs', base + '/'],
      ['Guides', base + '/blog/'],
      ...(item ? [[item.title, url]] : []),
    ].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
  });
}
const references = new Map();
const getBody = (slug) => {
  const original = fs.readFileSync(path.join(root, guidePath(slug), 'index.html'), 'utf8');
  const parts = original.split(mark.open);
  if (parts.length !== 2 || parts[1].split(mark.close).length !== 2)
    throw Error('Expected one marked guide body in ' + slug);
  const refs = original.split('<!-- guide-sources -->');
  if (refs.length !== 2 || refs[1].split('<!-- /guide-sources -->').length !== 2)
    throw Error('Expected one marked source list in ' + slug);
  references.set(slug, refs[1].split('<!-- /guide-sources -->')[0].trim());
  return sourceBody(parts[1].split(mark.close)[0].trim());
};
const bodies = new Map();
for (const slug of slugList) {
  const item = guides[slug];
  if (
    !categories[item.category] ||
    !item.published ||
    !item.modified ||
    item.related.length !== 2 ||
    new Set([slug, ...item.related]).size !== 3 ||
    item.related.some((other) => !guides[other])
  )
    throw Error('Guide metadata: ' + slug);
  const body = getBody(slug);
  const words = plain(body.split('<section class="references"')[0]).split(' ').length;
  item.minutes = Math.max(1, Math.ceil(words / 215));
  bodies.set(slug, body);
}
function head(item, slug) {
  const article = Boolean(slug);
  const url = base + (article ? guidePath(slug) : '/blog/');
  const title = article ? item.title : boardTitle;
  const image = article ? item : guides[featured[0]];
  const desc = article
    ? item.description
    : 'Find a practical Shopify guide on slow inventory, expiry dates, shipping costs, store changes or accessibility. Search by topic or browse the full library.';
  return `<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self' https:; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com;">
    <script src="/assets/analytics.js" defer${article ? '' : ' fetchpriority="low"'}></script>
    <meta name="referrer" content="strict-origin-when-cross-origin">
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="manifest" href="/site.webmanifest">
    <meta name="theme-color" content="#041824">
    <title>${esc(title)} | Attahir Labs</title>
    <meta name="description" content="${esc(desc)}">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="${article ? 'article' : 'website'}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(desc)}">
    <meta property="og:url" content="${url}">
    <meta property="og:site_name" content="Attahir Labs">
    <meta property="og:image" content="${base + photo(image)}">
    <meta property="og:image:width" content="1280">
    <meta property="og:image:height" content="720">
    <meta property="og:image:alt" content="${esc(image.alt)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(desc)}">
    <meta name="twitter:image" content="${base + photo(image)}">
    <meta name="twitter:image:alt" content="${esc(image.alt)}">
    ${breadcrumbs(article ? item : null, url)}`;
}
function shell(relative, source) {
  const file = path.join(root, relative);
  const next = applyCinematic(source, relative);
  if (fs.readFileSync(file, 'utf8') === next) return;
  changed.push(relative);
  if (write) fs.writeFileSync(file, next);
}
function image(item, sizes) {
  const small =
    item.image === 'post-holiday-overstock-shopify' ? '/assets/district/scarves-352.webp 352w, ' : '';
  return `<img src="${photo(item)}" srcset="${small}${photo(item, 'thumb')} 640w, ${item.image === 'post-holiday-overstock-shopify' ? '/assets/district/scarves-840.webp 840w, ' : ''}${photo(item)} 1280w" sizes="${sizes}" width="1280" height="720" alt="${esc(item.alt)}" fetchpriority="high" decoding="async">`;
}
function label(item) {
  return `<span class="topic">${esc(categories[item.category])}</span><span class="guide-time">${item.minutes} min read</span>`;
}
function card(slug, related = false) {
  const item = guides[slug],
    heading = related ? 'h3' : 'h2';
  const search = related ? '' : ` data-topic="${item.category}" data-terms="${esc(item.keywords || '')}"`;
  return `<a href="${guidePath(slug)}" class="guide-tile"${search} data-reveal>
  <div class="tile-photo"><img src="${photo(item, 'thumb')}" width="640" height="360" alt="" loading="lazy" decoding="async"></div>
  <div class="tile-info"><div class="guide-meta">${label(item)}</div>
    <${heading}>${esc(item.title)}</${heading}>
    ${related ? '' : `<p>${esc(item.description)}</p>`}
    <div class="tile-end"><span>${esc(item.format || 'Guide')}</span><span aria-hidden="true">↗</span></div>
  </div>
</a>`;
}
function faqSchema(body) {
  const faq = [];
  // Only serialize visible question/answer pairs. Never copy older hidden answers forward.
  for (const pair of body.matchAll(
    /<div class="faq-item">\s*<div class="faq-q">([\s\S]*?)<\/div>\s*<div class="faq-a">([\s\S]*?)<\/div>\s*<\/div>/g,
  )) {
    const name = plain(pair[1]),
      text = plain(pair[2]);
    if (name && text) faq.push({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } });
  }
  return faq.length ? '\n    ' + schema({ '@type': 'FAQPage', mainEntity: faq }) : '';
}
function contents(body) {
  const entries = [];
  for (const match of body.matchAll(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/g)) {
    const id = match[1].match(/\bid="([^"]+)"/)?.[1];
    if (!id) throw Error('Missing heading id on ' + match[2]);
    const heading = plain(match[2]);
    if (!/^(?:Disclaimer|Related guide|Quick answer)$/i.test(heading))
      entries.push(`<li><a href="#${id}">${esc(heading)}</a></li>`);
  }
  return entries.join('\n');
}
// These earlier Markdown exports also feed editorial tools. Keep them in step with the canonical HTML.
const legacyPosts = new Map(
  fs
    .readdirSync(path.join(root, '_posts'))
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const name = file.slice(11, -3);
      const slug = name === 'march-sales-slump-dead-stock' ? 'dead-stock-clearance-q2-2026' : name;
      if (!guides[slug]) throw Error('Associate this Markdown export with a guide: ' + file);
      return [slug, file];
    }),
);
function syncMarkdown(slug, raw) {
  if (!legacyPosts.has(slug)) return;
  const article = guides[slug];
  const target = '_posts/' + legacyPosts.get(slug);
  const fields = {
    layout: 'post',
    title: article.title,
    slug,
    date: article.published,
    last_modified_at: article.modified,
    description: article.description,
    author: organization.name,
  };
  const front = Object.entries(fields)
    .map(([key, value]) => key + ': ' + JSON.stringify(value))
    .join('\n');
  const next =
    ['---', front, '---', '', article.intro, '', raw, '', action(slug), '', references.get(slug)]
      .join('\n')
      .trimEnd() + '\n';
  const file = path.join(root, target);
  if (fs.readFileSync(file, 'utf8') === next) return;
  changed.push(target);
  if (write) fs.writeFileSync(file, next);
}
function article(slug) {
  const item = guides[slug],
    url = base + guidePath(slug),
    category = categories[item.category];
  const copy = bodies.get(slug);
  const raw = withWorksheet(slug, copy);
  syncMarkdown(slug, copy.replace('<!-- worksheet -->\n', ''));
  const toc = contents(raw + references.get(slug));
  const byline = `<div class="guide-date"><span>By Attahir Labs</span><span>Published <time datetime="${item.published}">${date(item.published)}</time></span>${item.modified === item.published ? '' : `<span>Updated <time datetime="${item.modified}">${date(item.modified)}</time></span>`}</div>`;
  const data = {
    '@type': 'Article',
    '@id': url + '#article',
    headline: item.title,
    description: item.description,
    url,
    mainEntityOfPage: url,
    image: base + photo(item),
    datePublished: item.published,
    dateModified: item.modified,
    articleSection: category,
    inLanguage: 'en',
    author: organization,
    publisher: organization,
  };
  const content = `${head(item, slug)}
    <meta property="article:published_time" content="${item.published}">
    <meta property="article:modified_time" content="${item.modified}">
    ${schema(data)}${faqSchema(raw)}
    <link rel="stylesheet" href="/blog/blog-cta.css?v=20261226">
</head>
<body data-page="article">
<header class="al-header"></header>
<main id="main">
<article class="guide-page"${item.requiresReview ? ' data-tariff-authority-state="review-required"' : ''}>
  <div class="guide-hero al-dark">
    <div class="al-width">
      <div>
        <a href="/blog/" class="guide-return">← All guides</a>
        <div class="guide-meta">${label(item)}</div>
        <h1>${esc(item.title)}</h1>
        <p class="al-lead" id="quick-answer">${esc(item.intro)}</p>
        ${byline}
      </div>
      <figure class="guide-photo">${image(item, '(max-width: 840px) 92vw, (max-width: 1500px) 40vw, 580px')}</figure>
    </div>
  </div>
  <div class="reading-layout al-width">
    <aside class="reading-rail">
      <details class="guide-outline">
        <summary>In this guide</summary>
        <ol>${toc}</ol>
      </details>
      <a class="back-up" href="#main">Back to top ↑</a>
    </aside>
    <div class="post-content">
      ${mark.open}
${raw}
      ${mark.close}
      ${action(slug)}
      <!-- guide-sources -->
${references.get(slug)}
      <!-- /guide-sources -->
      <a class="back-up mobile-up" href="#main">Back to top ↑</a>
    </div>
  </div>
</article>
<section class="up-next">
  <div class="al-width"><div class="read-on"><h2 class="al-heading">Keep reading</h2><a class="al-link" href="/blog/">All guides</a></div>
    <div class="related-tiles">${item.related.map((key) => card(key, true)).join('\n')}</div>
  </div>
</section>
</main>
<footer></footer>
</body>
</html>
`;
  shell('blog/' + slug + '/index.html', content);
}
function journal() {
  const primary = featured[0],
    item = guides[primary];
  const all = [
    ...new Set([
      ...featured,
      ...slugList.sort(
        (a, b) => guides[b].published.localeCompare(guides[a].published) || a.localeCompare(b),
      ),
    ]),
  ];
  const collection = {
    '@type': 'CollectionPage',
    '@id': base + '/blog/#guides',
    name: boardTitle,
    url: base + '/blog/',
    publisher: organization,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: all.length,
      itemListElement: all.map((slug, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: base + guidePath(slug),
        name: guides[slug].title,
      })),
    },
  };
  const source = `${head(null, null)}
</head>
<body data-page="blog" data-tariff-authority-state="review-required">
<header class="al-header"></header>
<main id="main">
  <div class="al-dark journal-intro">
    <div class="al-width">
      <div class="journal-heading"><p class="al-kicker">Field guides</p>
        <h1 class="al-title">The shopkeeper’s<br> reading room.</h1>
        <p class="al-lead">Practical Shopify guides for the decisions you make on the shop floor, in the stockroom and at your desk.</p>
      </div>
      <a href="${guidePath(primary)}" class="journal-pick" data-description="${esc(item.description)}" data-label="${esc(categories[item.category])}" data-time="${item.minutes}" data-format="${esc(item.format || 'Guide')}" data-topic="${item.category}" data-terms="${esc(item.keywords || '')}">
        <div class="tile-photo">${image(item, '(max-width:620px) 32vw, (max-width:840px) 39vw, (max-width:1500px) 44vw, 650px')}</div>
        <div class="pick-note"><span>Editor’s pick</span><h2>${esc(item.title)}</h2><span aria-hidden="true">↗</span></div>
      </a>
    </div>
  </div>
  <div class="al-width">
    <div class="journal-controls" hidden>
      <div class="query-field" role="search">
        <label for="guide-search">Search guides</label>
        <div><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" id="guide-search" autocomplete="off" placeholder="Try “markdowns” or “expiry dates”" maxlength="100">
        </div>
      </div>
      <fieldset class="topics"><legend>Browse by topic</legend>
        <div>${[['all', 'All'], ...Object.entries(categories)].map(([id, label], i) => `<button data-filter="${id}" aria-pressed="${!i}" type="button">${esc(label)}</button>`).join('')}</div>
      </fieldset>
    </div>
    <div class="journal-summary"><p id="result-count" role="status">${all.length} guides</p><button type="button" class="clear" hidden>Clear filters</button></div>
    <div id="guide-list">${all
      .slice(1)
      .map((key) => card(key))
      .join('\n')}</div>
    <div class="no-results" hidden><h2>No matching guides</h2><p>Try a shorter search or choose a different topic.</p><button type="button" class="al-action dark">Show all topics</button></div>
    <div class="more-guides" hidden>
      <button class="al-action dark" type="button">Show more guides</button>
      <button class="show-all" type="button">Show all</button>
    </div>
    <p class="journal-notice"><strong>Importing to the U.S.?</strong> No universal current U.S. tariff rate is available from country of origin alone. Consult the official sources in each guide before pricing a shipment.</p>
    <div class="journal-end"><h2>Ready to try the numbers?</h2><a class="al-link" href="/tools/">Explore free tools</a></div>
  </div>
</main>
    ${schema(collection)}
<footer></footer>
</body>
</html>
`;
  shell('blog/index.html', source);
}
// The edge handles the permanent redirects. On a plain static host keep a
// single usable destination and deliberately skip both motion and tracking.
for (const [, old, destination, slug] of fs
  .readFileSync(path.join(root, '_redirects'), 'utf8')
  .matchAll(/^\/(blog\/[^/ ]+\/) (\/blog\/([^/ ]+)\/) 301$/gm)) {
  const item = guides[slug];
  if (!item) throw Error('Unknown redirect destination ' + destination);
  shell(
    old + 'index.html',
    `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; base-uri 'self'; form-action 'none'">
    <script src="/assets/analytics.js" data-analytics-transport="disabled"></script>
    <title>Guide moved | Attahir Labs</title>
    <meta name="robots" content="noindex,follow">
    <link rel="canonical" href="${base + destination}">
    <meta http-equiv="refresh" content="0; url=${destination}">
    <link rel="stylesheet" href="/assets/district/site.css?v=20261226">
</head>
<body data-view="redirect">
  <main class="al-width" id="main">
    <h1>This guide has moved</h1>
    <p><a href="${destination}">${esc(item.title)}</a></p>
  </main>
</body>
</html>
`,
  );
}
for (const slug of slugList) article(slug);
journal();
if (changed.length && !write) {
  console.error(
    'Run node tools/sync-blog-cta-contract.mjs --write for ' +
      changed.length +
      ' changed guides. First difference in ' +
      changed[0],
  );
  process.exitCode = 1;
} else console.log(`Checked ${slugList.length} guides and library. Updated ${changed.length} files.`);
