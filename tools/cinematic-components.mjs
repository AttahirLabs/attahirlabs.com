// Shared, static site shell. Only the home page needs the camera runtime.
import { applyCTAContract } from './cta-components.mjs';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { searchMetadata } from './search-metadata.mjs';
const version = '20261229';
// Keep each layout cacheable until its own contents change.
const assetVersion = (file) =>
  createHash('sha256')
    .update(fs.readFileSync(new URL(`../assets/district/${file}`, import.meta.url)))
    .digest('hex')
    .slice(0, 12);
const layoutStyles = new Map(
  ['site', 'home', 'product', 'directory', 'services', 'tour'].map((name) => [
    'district/' + name, assetVersion(name + '.css'),
  ]),
);
const scripts = new Map(
  ['site', 'home', 'product'].map((name) => ['district/' + name, assetVersion(name + '.js')]),
);
const { products, unlistedApps } = JSON.parse(
  fs.readFileSync(new URL('../data/public-apps.json', import.meta.url)),
);
const pages = [
  ['Apps', '/apps/'],
  ['Web design', '/web-design/'],
  ['Free tools', '/tools/'],
  ['Guides', '/blog/'],
];
const tasks = {
  stockclearance: 'Clear slow sellers',
  shelflife: 'Track expiry dates',
  tariffshield: 'Check import margins',
  storechronicle: 'Trace store changes',
  accessshield: 'Accessibility · Coming soon',
  warrantytracker: 'Warranties · Coming soon',
};
const calculators = [
  ['Inventory calculator', '/apps/stockclearance/#calculator', 'Check the cost of slow sellers'],
  ['Shipping calculator', '/shipping/', 'Compare parcel costs'],
  ['Duty checklist', '/duty/', 'U.S. quartz · Estimates paused'],
  ['Accessibility checker', '/tools/access-checker/', 'Scan a storefront page'],
];
const brand =
  '<a class="al-brand" href="/" aria-label="AttahirLabs home">Attahir<span>Labs</span><i aria-hidden="true"></i></a>';
const appMenu = [...products, ...unlistedApps].map((p) => [
  p.name,
  p.path || `/apps/${p.slug}/`,
  tasks[p.slug || p.path.split('/')[2]],
]);
const submenu = (entries, key) =>
  `<button class="al-disclosure" type="button" aria-expanded="false" aria-controls="${key}-links" aria-label="Show ${key} links" hidden></button><div class="${key}-dropdown" id="${key}-links">${entries.map(([label, href, hint]) => `<a href="${href}"><strong>${label}</strong><span>${hint}</span></a>`).join('')}</div>`;
function header(relative) {
  const home = relative === 'index.html';
  const service = relative === 'web-design/start/index.html';
  const links = pages
    .map(([label, href]) => {
      const key = href.split('/')[1];
      const current =
        relative === key + '/index.html'
          ? ' aria-current="page"'
          : relative.startsWith(key + '/')
            ? ' data-section="active"'
            : '';
      const more = home
        ? ''
        : key === 'apps'
          ? submenu(appMenu, key)
          : key === 'tools'
            ? submenu(calculators, key)
            : '';
      return `<div class="nav-item-${key}"><a href="${href}"${current}>${label}</a>${more}</div>`;
    })
    .join('');
  const project = service
    ? '<a href="/contact">Contact</a>'
    : '<a href="/web-design/start/">Start a project</a>';
  return `<header class="al-header"${home ? ' id="top"' : ''}>
  <div class="al-width">${brand}
    <button type="button" class="al-menu" data-menu-toggle aria-expanded="false" aria-controls="site-menu" aria-label="Open navigation" hidden><span></span><span></span></button>
    <nav id="site-menu" data-menu aria-label="Main navigation">${links}<div class="nav-item-project">${project}</div></nav>
  </div>
</header>`;
}
function footer(relative) {
  const product = relative.match(/^apps\/([^/]+)\/index\.html$/)?.[1];
  const privacy = product
    ? '#' + (products.some((p) => p.slug === product) ? product : 'release-notifications')
    : '';
  return `<footer class="al-footer">
  <div class="al-width">
    <div class="al-signature">${brand}<p>Shopify apps and web design for independent stores.</p></div>
    <div class="al-column"><strong>Storefront</strong><a href="/apps/">Shopify apps</a><a href="/web-design/">Web design</a><a href="/web-design/start/">Start a project</a></div>
    <div class="al-column"><strong>Resources</strong><a href="/tools/">Free tools</a><a href="/blog/">Guides</a><a href="/contact">Contact</a></div>
    <div class="al-bottom"><span>© 2026 Attahir Labs</span><a href="/privacy${privacy}">Privacy</a><a href="/terms">Terms</a></div>
  </div>
</footer>`;
}
export function cinematicRoute(relative) {
  if (/^apps\/[^/]+\/index\.html$/.test(relative)) return 'product';
  if (relative.startsWith('apps/') && relative !== 'apps/index.html') return 'watch';
  return (
    {
      'index.html': 'home',
      'apps/index.html': 'apps',
      'tools/index.html': 'tools',
      'web-design/index.html': 'services',
      'web-design/start/index.html': 'inquiry',
      'blog/index.html': 'journal',
      'contact.html': 'contact',
      'privacy.html': 'legal',
      'terms.html': 'legal',
      'analytics-preferences/index.html': 'preferences',
      'duty/index.html': 'duty',
      'duty/rates/index.html': 'rates',
      'shipping/index.html': 'shipping',
      'tools/access-checker/index.html': 'access-checker',
      '404.html': 'missing',
    }[relative] || (relative.startsWith('blog/') ? 'article' : 'utility')
  );
}
const styles = {
  home: ['district/tour', 'district/home'],
  article: ['district/reading', 'district/article'],
  journal: ['district/reading', 'district/journal'],
  legal: ['district/utility'],
  preferences: ['district/utility'],
  contact: ['district/utility'],
  missing: ['district/utility'],
  'access-checker': ['district/utility'],
  services: ['district/services'],
  inquiry: ['district/services'],
  apps: ['district/directory'],
  tools: ['district/directory'],
  product: ['district/product'],
  shipping: ['district/calculators'],
  duty: ['district/calculators'],
  rates: ['district/calculators'],
  watch: ['district/watch'],
};
function resources(route, withSheet, relative) {
  const hasTourExample = /^apps\/(?:shelflife|tariffshield|storechronicle)\/index\.html$/.test(relative);
  const css = (name) => {
    const revision = layoutStyles.get(name) || version;
    return `<link rel="stylesheet" href="/assets/${name}.css?v=${revision}">`;
  };
  const js = (name) => {
    const revision = scripts.get(name) || version;
    if (name === 'district/home')
      return `<link rel="modulepreload" href="/assets/district/journey.js">\n<script type="module" blocking="render" src="/assets/district/home.js?v=${revision}"></script>`;
    // On every route the direction must be set before pagereveal. Only the
    // three linked examples need their selected demo state on first paint.
    const sample = name === 'district/product';
    const beforePaint = name === 'district/site' || (sample && hasTourExample);
    return `<script defer${beforePaint ? ' blocking="render"' : ''} src="/assets/${name}.js?v=${revision}"></script>`;
  };
  return [
    '<link rel="preload" href="/assets/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossorigin fetchpriority="high">',
    css('district/site'),
    ...(styles[route] || []).map(css),
    js('district/site'),
    ...(withSheet ? [css('district/worksheet'), js('district/worksheet')] : []),
    ...(['home', 'journal', 'product', 'services'].includes(route) ? [js('district/' + route)] : []),
  ].join('\n');
}
export function applyCinematic(source, relative) {
  if (!source.includes('</head>') || (relative.startsWith('blog/') && /http-equiv=["']refresh/i.test(source)))
    return source;
  const route = cinematicRoute(relative);
  let html = applyCTAContract(source, relative);
  // Remove the retired theme layers and the last generated resource list.
  html = html
    .replace(
      /<link\b[^>]*href="\/(?:apps\/(?:apps|footer-logo|product-pages|shelflife\/shelflife)|site-nav|assets\/(?:district\/[a-z-]+|vector|studio|cinematic-site|cinema\/motion|navy-district\/style))\.css[^"]*"[^>]*>\s*/g,
      '',
    )
    .replace(
      /<script\b[^>]*src="\/assets\/(?:vector|cinema\/motion|navy-district\/scene|district\/(?:site|product|journal|home|services|worksheet))\.js[^"]*"[^>]*><\/script>\s*/g,
      '',
    )
    .replace(/<link rel="modulepreload" href="\/assets\/district\/journey\.js">\s*/g, '')
    .replace(/<link rel="preload" href="\/assets\/fonts\/manrope-latin\.woff2"[^>]*>\s*/g, '')
    .replace(/<meta http-equiv="X-Content-Type-Options"[^>]*>\s*/gi, '')
    .replace(/\s*<\/head>/, `\n${resources(route, html.includes('data-sheet='), relative)}\n</head>`)
    .replace(
      /<body([^>]*)>/,
      (_, attrs) =>
        `<body${attrs.replace(/ data-(?:cinematic-site|cinematic-route|view|motion)(?:="[^"]*")?/g, '')} data-view="${route}">`,
    )
    .replace(/ data-cinematic-(?:depth|reveal)(?:="[^"]*")?/g, '')
    .replace(/<aside class="cinema-footer-controls"[^>]*>[\s\S]*?<\/aside>/g, '');
  // Opt in at the start of the document. A stylesheet arriving after first paint
  // can cancel a cross-document animation, including a quick back navigation.
  const motion =
    '<style data-navigation-motion>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto;}}</style>';
  html = html
    .replace(/<style data-navigation-motion>[^<]*<\/style>\s*/g, '')
    .replace(/<head>\s*/, '<head>\n    ' + motion + '\n    ');
  // Keep optional measurement after the navigation script. Deferred scripts run
  // in source order, so a low-priority download before it would gate the first paint.
  const optional = '<script src="/assets/analytics.js" defer fetchpriority="low"></script>';
  if (html.includes(optional)) {
    html = html
      .replace(
        /^[ \t]*<script src="\/assets\/analytics\.js" defer fetchpriority="low"><\/script>[ \t]*\n?/m,
        '',
      )
      .replace(
        /(<script defer blocking="render" src="\/assets\/district\/site\.js[^"]*"><\/script>)/,
        '$1\n    ' + optional,
      );
  }
  const nav = header(relative);
  if (html.includes('<header class="al-header"'))
    html = html.replace(/<header class="al-header"[\s\S]*?<\/header>/, nav);
  else if (route === 'watch' || route === 'inquiry' || route === 'home')
    html = html.replace(/<header\b[\s\S]*?<\/header>/, nav);
  else html = html.replace(/<nav\b[\s\S]*?<\/nav>/, nav);
  const foot = footer(relative);
  if (html.includes('</footer>')) html = html.replace(/<footer\b[\s\S]*?<\/footer>/, foot);
  else html = html.replace('</body>', foot + '\n</body>');
  if (!html.includes('class="skip-link"') && html.includes('id="main"'))
    html = html.replace(/(<body[^>]*>)/, '$1\n<a class="skip-link" href="#main">Skip to content</a>');
  html = html.replace(
    /<img\b(?![^>]*\bsrcset=)([^>]*?)(src="\/assets\/icons\/(stockclearance|shelflife|tariffshield|storechronicle)-suite\.png")/g,
    '<img$1$2 srcset="/assets/icons/$3-144.webp 1x"',
  );
  // Only the displayed preview is reduced. The anchor always preserves the full-size original.
  html = html.replace(
    /<img\b(?![^>]*\bsrcset=)([^>]*?)src="(\/assets\/apps\/[^"]+)\.(png|jpg)"/g,
    (match, attrs, stem) => {
      const small = stem + '-small.webp';
      return fs.existsSync(new URL('..' + small, import.meta.url))
        ? match + ' srcset="' + small + ' 1x"'
        : match;
    },
  );
  return searchMetadata(
    html
      .replace(/href="\/(terms|privacy|contact)\.html([#"?])/g, 'href="/$1$2')
      .replace(/(<meta name="theme-color" content=")[^"]+/g, '$1#041824')
      .replace(/[ \t]+$/gm, ''),
    route,
  );
}
