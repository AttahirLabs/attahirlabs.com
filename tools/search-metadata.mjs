// Metadata for the static, indexable site. Articles own their photo and publication metadata.
import fs from 'node:fs';
import { escapeHTML as esc } from './design-components.mjs';

const root = 'https://attahirlabs.com';
const org = {
  '@id': root + '/#organization',
  '@type': 'Organization',
  name: 'Attahir Labs',
  url: root + '/',
};
const website = {
  '@id': root + '/#website',
  '@type': 'WebSite',
  name: 'Attahir Labs',
  url: root + '/',
  alternateName: 'AttahirLabs',
  publisher: org,
  inLanguage: 'en',
};
const { products, unlistedApps } = JSON.parse(
  fs.readFileSync(new URL('../data/public-apps.json', import.meta.url)),
);
const apps = [
  ...products.map((p) => [p.name, '/apps/' + p.slug + '/']),
  ...unlistedApps.map((p) => [p.name, p.path]),
];
const tools = [
  ['Inventory cost calculator', '/apps/stockclearance/#calculator'],
  ['Shipping calculator', '/shipping/'],
  ['Weeks of stock calculator', '/blog/dead-stock-prevention-guide-shopify-slow-movers/#worksheet'],
  ['Minimum sale price calculator', '/blog/schedule-shopify-markdowns-with-a-minimum-price/#worksheet'],
  ['Landed cost calculator', '/blog/how-to-calculate-landed-cost/#worksheet'],
  ['U.S. quartz duty checklist', '/duty/'],
  ['Accessibility checker', '/tools/access-checker/'],
];
const destinations = {
  '/apps/': 'Shopify apps',
  '/tools/': 'Free tools',
  '/shipping/': 'Shipping calculator',
  '/duty/': 'Duty checklist',
  '/duty/rates/': 'Historical tariff assumptions',
  '/contact': 'Contact',
  '/privacy': 'Privacy policy',
  '/terms': 'Terms of service',
  '/web-design/': 'Web design',
  '/web-design/start/': 'Start a project',
  ...Object.fromEntries(apps.map(([name, path]) => [path, name])),
};
const parents = {
  '/shipping/': '/tools/',
  '/duty/': '/tools/',
  '/duty/rates/': '/duty/',
  '/web-design/start/': '/web-design/',
};
const photos = {
  '/': ['district/street.webp', 'A miniature shop, café and stockroom lit up at dusk.'],
  '/apps/': ['district/warehouse.webp', 'A worker prepares a batch of sweaters for sale.'],
  '/web-design/': [
    'studio/daystem-collection-to-product.jpg',
    'A collection page from the Daystem demo storefront.',
  ],
  '/web-design/start/': [
    'studio/coffee-editorial.webp',
    'A coffee product prepared for a storefront design.',
  ],
  '/apps/accessshield/': [
    'blog/is-shopify-ada-compliant-2026/read.webp',
    'A laptop set up for keyboard testing.',
  ],
  '/apps/warrantytracker/': [
    'blog/shopify-warranty-management-what-merchants-need-to-track/read.webp',
    'A support agent checks an order.',
  ],
  '/tools/': [
    'blog/amazon-fba-landed-cost-guide/read.webp',
    'Cartons, paperwork and shipping tools on a packing bench.',
  ],
  '/shipping/': [
    'blog/customs-broker-due-diligence-checklist-for-shopify-merchants/read.webp',
    'Outgoing parcel on a shipping scale.',
  ],
  '/duty/': ['blog/quartz-countertop-tariffs-2026/read.webp', 'Quartz surface samples laid out for review.'],
  '/duty/rates/': ['blog/hts-code-lookup/read.webp', 'Trade documents ready for review.'],
};
function jsonld(value) {
  return (
    '<script type="application/ld+json">' +
    JSON.stringify({ '@context': 'https://schema.org', ...value }).replaceAll('<', '\\u003c') +
    '</script>'
  );
}
function crumbs(url, heading) {
  const items = [];
  let path = new URL(url).pathname;
  while (path !== '/') {
    items.unshift([destinations[path] || heading, path]);
    path = parents[path] || path.replace(/[^/]+\/?$/, '') || '/';
  }
  items.unshift(['Attahir Labs', '/']);
  return jsonld({
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name,
      item: root + path,
    })),
  });
}
const decode = (s) => s.replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"');
function meta(key, content) {
  return (
    '<meta ' +
    (key.startsWith('og:') ? 'property' : 'name') +
    '="' +
    key +
    '" content="' +
    esc(content) +
    '">'
  );
}
export function searchMetadata(html, route) {
  if (['journal', 'article', 'missing', 'preferences', 'access-checker'].includes(route)) return html;
  const url = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const path = new URL(url).pathname;
  const title = decode(html.match(/<title>([^<]+)<\/title>/)?.[1] || '');
  const desc = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] || '');
  if (!url?.startsWith(root + '/') || !title || !desc) throw Error('Missing base metadata on ' + url);
  const product = products.find((p) => path === '/apps/' + p.slug + '/');
  const heading = route === 'watch' ? title.split(' | ')[0] : title;
  const short = destinations[path] || heading;
  const [photo, alt] = photos[path] || [];
  const image = photo
    ? root + '/assets/' + photo
    : product
      ? root + product.icon
      : route === 'watch'
        ? html.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
        : root + '/icon-512.png';
  const imageAlt =
    alt || (product ? product.name + ' app icon' : route === 'watch' ? heading : 'Attahir Labs logo');
  const rich = [];
  if (route === 'home') rich.push(jsonld(website));
  else rich.push(crumbs(url, heading));
  const base = {
    name: heading,
    description: desc,
    url,
    publisher: org,
    inLanguage: 'en',
    isPartOf: { '@id': website['@id'] },
  };
  if (route === 'apps' || route === 'tools') {
    const items = route === 'apps' ? apps : tools;
    rich.push(
      jsonld({
        '@type': 'CollectionPage',
        ...base,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: items.length,
          itemListElement: items.map(([name, p], i) => ({
            '@type': 'ListItem',
            name,
            url: root + p,
            position: i + 1,
          })),
        },
      }),
    );
  } else if (['legal', 'contact', 'inquiry', 'rates'].includes(route) || (route === 'product' && !product)) {
    rich.push(
      jsonld({
        '@type': route === 'contact' ? 'ContactPage' : 'WebPage',
        ...base,
        ...(route === 'product' ? { about: { '@type': 'Thing', name: short } } : {}),
      }),
    );
  }
  const tags = [
    meta('og:type', route === 'watch' ? 'video.other' : 'website'),
    meta('og:site_name', 'Attahir Labs'),
    meta('og:title', heading),
    meta('og:description', desc),
    meta('og:url', url),
    meta('og:image', image),
    meta('og:image:alt', imageAlt),
    meta('twitter:card', photo || route === 'watch' ? 'summary_large_image' : 'summary'),
    meta('twitter:title', heading),
    meta('twitter:description', desc),
    meta('twitter:image', image),
    meta('twitter:image:alt', imageAlt),
    ...rich,
  ];
  const start = '<!-- search-metadata -->',
    end = '<!-- /search-metadata -->';
  return html
    .replace(/\s*<!-- search-metadata -->[\s\S]*?<!-- \/search-metadata -->/g, '')
    .replace(/\s*<meta\b[^>]*(?:property="og:(?!video)|name="twitter:)[^>]*>/g, '')
    .replace(/\s*<\/head>/, '\n' + start + '\n' + tags.join('\n') + '\n' + end + '\n</head>');
}
