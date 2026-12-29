import { stockClearancePage } from './stockclearance-page.mjs';
import fs from 'node:fs';
import { productHeading, walkthrough } from './design-components.mjs';
import { productExample } from './product-examples.mjs';
import { applyCinematic } from './cinematic-components.mjs';
import { cinematicHomeCards, cinematicUpcomingApps } from './cinematic-home-components.mjs';
import { syncNavyHome } from './navy-home-components.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data/public-apps.json'), 'utf8'));
const check = process.argv.includes('--check');
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const list = (items) => `<ul>${items.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
const install = (p, where = 'app_page_hero') =>
  `${p.listing}?utm_source=attahirlabs&utm_medium=website&utm_campaign=${p.slug}&utm_content=${where}`;
const cta = (p, where, dark = false) =>
  `<a class="al-action btn btn-primary${dark ? ' dark' : ''}" href="${esc(install(p, where))}" rel="noopener" target="_blank">${esc(p.ctaLabel || `Install ${p.name}`)}</a>`;
const intro = (kicker, title, copy = '') => {
  const detail = typeof copy === 'string'
    ? esc(copy)
    : `<a href="${esc(copy.href)}">${esc(copy.label)}</a>`;
  return `<div class="section-head"><div class="al-kicker">${esc(kicker)}</div><h2>${esc(title)}</h2>${detail ? `<p class="section-copy">${detail}</p>` : ''}</div>`;
};
const section = (id, content, classes = '') =>
  `<section id="${id}"${classes ? ` class="${classes}"` : ''}><div class="container">${content}</div></section>`;
function main(p) {
  const details = p.detailsFile ? fs.readFileSync(path.join(root, p.detailsFile), 'utf8').trim() : '';
  if (p.slug === 'stockclearance') return stockClearancePage(p, { cta, esc, install, details });
  const hero = `<section class="product-hero al-dark"><div class="container">
   <div class="hero-copy">
    ${productHeading(p)}
    <h1 class="al-title">${esc(p.headline)}</h1>
    <p class="al-lead">${esc(p.description)}</p>
    <div class="button-row">${cta(p, 'app_page_hero')}</div>
    <p class="plan-summary">${esc(p.priceSummary)}</p>
   </div>${productExample(p)}
 </div></section>`;
  const links = `<nav class="product-links" aria-label="On this page"><a href="#features">Features</a><a href="#screenshots">Screenshots</a><a href="#setup">Getting started</a>${p.slug === 'storechronicle' ? '<a href="#coverage">Coverage</a>' : p.slug === 'tariffshield' ? '<a href="#estimates">Duty coverage</a>' : '<a href="#receiving-to-fefo">CSV example</a>'}<a href="#pricing">Pricing</a><a href="#faq">Questions</a></nav>`;
  const scope = p.scopeNote
    ? section(
        'estimates',
        intro('Automatic duty estimates', 'Which imports qualify?', 'You can compare your own quotes across markets. Automatic estimates have narrower coverage.') +
          `<div><p>TariffShield can estimate duty for selected U.S. quartz surface imports when current rate data is available. <strong>Complete reviewed filing facts are required.</strong></p><p>${esc(p.scopeNote)}</p><p>${esc(p.planCoverageNote)}</p><a class="al-link" href="${p.coverageGuide}">${esc(p.coverageGuideLabel)}</a></div>`,
        'two-col',
      )
    : '';
  const features = section(
    'features',
    intro('Features', p.workflowTitle) +
      `<div class="feature-grid">${p.features.map(([h, t], i) => `<article data-reveal><span aria-hidden="true">0${i + 1}</span><h3>${esc(h)}</h3><p>${esc(t)}</p></article>`).join('')}</div>`,
  );
  const setupTitles = {
    shelflife: 'Track two lots on one shelf.',
    tariffshield: 'Compare your first two quotes.',
    storechronicle: 'Build a useful history.',
  };
  // ShelfLife already links to its guide in the CSV section.
  const reading = p.slug === 'shelflife' ? '' : { href: p.guide, label: p.guideLabel };
  const setup = section(
    'setup',
    intro('Getting started', setupTitles[p.slug], reading) +
      `<ol class="setup-grid">${p.steps.map(([h, t], i) => `<li><span class="step-number" aria-hidden="true">0${i + 1}</span><div><h3>${esc(h)}</h3><p>${esc(t)}</p></div></li>`).join('')}</ol>`,
    'two-col',
  );
  if (p.plans.length !== 1 || p.plans[0].price !== 0) throw new Error(`Review plan copy for ${p.name}`);
  const pricing = section(
    'pricing',
    intro('Pricing', p.pricingHeading, p.pricingDescription) +
      `<div class="card plan-card">
   <h3>Free</h3><p class="plan-cycle">No subscription charge</p>
   ${list(p.plans[0].features)}
   ${cta(p, 'app_page_cta', true)}
 </div>`,
    'two-col',
  );
  const faq = section(
    'faq',
    intro('Common questions', `Before you install ${p.name}.`, {
      href: 'mailto:support@attahirlabs.com',
      label: 'Contact support',
    }) +
      `<div class="faq-list">${p.faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}</div>`,
    'two-col',
  );
  const footer = section(
    'next',
    intro('Available on the Shopify App Store', p.nextTitle) +
      `<div class="button-row">${cta(p, 'app_page_footer')}</div>`,
    'two-col al-dark',
  );
  return `<main class="product-page" id="main">\n${[hero, links, features, walkthrough(p), setup, scope, details, pricing, faq, footer].filter(Boolean).join('\n')}\n</main>`;
}
function schemas(p) {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: p.listingName,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Shopify',
      url: `https://attahirlabs.com/apps/${p.slug}/`,
      description: p.description,
      image:
        'https://attahirlabs.com' +
        (p.slug === 'stockclearance'
          ? '/assets/apps/stockclearance/stock-reviews.png'
          : p.screenshots[0].src),
      featureList: p.features.map(([name]) => name),
      publisher: {
        '@type': 'Organization',
        '@id': 'https://attahirlabs.com/#organization',
        name: 'Attahir Labs',
        url: 'https://attahirlabs.com/',
      },
      offers: p.plans.flatMap((plan) => [
        {
          name: plan.name,
          '@type': 'Offer',
          price: String(plan.price),
          priceCurrency: catalog.currency,
          url: p.listing,
          description:
            plan.price === 0
              ? 'Free plan'
              : `${plan.period === 'year' ? 'Annual' : 'Monthly'} billing${plan.trialDays ? `; ${plan.trialDays}-day free trial` : ''}`,
        },
        ...(plan.alternate
          ? [
              {
                '@type': 'Offer',
                name: `${plan.name} annual`,
                price: String(plan.alternate),
                priceCurrency: catalog.currency,
                url: p.listing,
                description: `Annual billing; ${plan.trialDays}-day free trial`,
              },
            ]
          : []),
      ]),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: p.faqs.map(([name, text]) => ({
        '@type': 'Question',
        name,
        acceptedAnswer: { '@type': 'Answer', text },
      })),
    },
  ]
    .map((s) => `<script type="application/ld+json">\n${JSON.stringify(s, null, 2)}\n</script>`)
    .join('\n');
}
function write(relative, content) {
  const file = path.join(root, relative);
  const before = fs.readFileSync(file, 'utf8');
  content = applyCinematic(content, relative);
  if (content === before) return;
  if (check) {
    console.error(`${relative} differs from the product reference; run node tools/sync-product-pages.mjs`);
    process.exitCode = 1;
  } else fs.writeFileSync(file, content);
}
for (const p of catalog.products) {
  const relative = `apps/${p.slug}/index.html`;
  let html = fs.readFileSync(path.join(root, relative), 'utf8');
  html = html
    .replace(/\s*<!-- search-metadata -->[\s\S]*?<!-- \/search-metadata -->/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/g, '');
  html = html.replace(/<body[^>]*>/, `<body data-product="${p.slug}" data-page="product">`);
  html = html.replace(/<main(?:\s[^>]*)?>[\s\S]*?<\/main>/, main(p));
  if (p.pageTitle) {
    html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(p.pageTitle)}</title>`);
    html = html.replace(
      /<meta property="og:title" content="[^"]*">/,
      `<meta property="og:title" content="${esc(p.pageTitle)}">`,
    );
  }
  html = html.replace(
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${esc(p.metaDescription || p.description)}">`,
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*">/,
    `<meta property="og:description" content="${esc(p.metaDescription || p.description)}">`,
  );
  html = html.replace(
    /\s*<link rel="preload" href="\/assets\/fonts\/manrope-latin.woff2"/,
    (match) => '\n' + schemas(p) + '\n' + match.trimStart(),
  );
  write(relative, html);
}
const displayOrder = ['stockclearance', 'shelflife', 'tariffshield', 'storechronicle'];
const cardProducts = [...catalog.products].sort(
  (a, b) => displayOrder.indexOf(a.slug) - displayOrder.indexOf(b.slug),
);
const photo = {
  stockclearance: 'post-holiday-overstock-shopify',
  shelflife: 'shopify-food-recall-batch-tracking-bulk-salmonella-2026',
  tariffshield: 'customs-broker-shopify',
  storechronicle: 'how-to-track-who-changed-a-shopify-product-and-why-shopify-s-native-logs-fall-short',
};
const cards = cardProducts
  .map(
    (p) => `<article class="card app-card" data-app="${p.slug}" data-reveal>
 <a class="app-photo" href="/apps/${p.slug}/" aria-label="Learn about ${p.name}"><img src="/assets/blog/${photo[p.slug]}/thumb.webp" alt="" width="640" height="360" loading="lazy"></a>
 <div class="app-ident"><img class="app-icon" src="${p.icon}" alt="${p.slug === 'shelflife' ? 'ShelfLife app icon' : esc(p.iconAlt)}" width="54" height="54" loading="lazy">
 <div><h3><a href="/apps/${p.slug}/">${p.name}</a></h3><span>${esc(p.priceSummary)}</span></div></div>
 <p class="app-benefit">${esc(p.scenario)}</p>
 <p class="app-description">${esc(p.summary)}</p>
 <div class="app-actions">${cta(p, 'apps_hub_hero', true)}</div>
</article>`,
  )
  .join('\n');
const hubMain = `<main id="main">
  <section class="directory-intro al-dark">
    <div class="al-width">
      <div>
        <div class="al-kicker">Shopify apps</div><h1 class="al-title">What needs your attention?</h1>
        <p class="al-lead">Choose the job you need to do in Shopify.</p>
        <div class="workflow-links">
          ${cardProducts.map((p) => `<a class="workflow-row" href="/apps/${p.slug}/"><span>${esc(p.outcome)}</span><span class="status status-live">${p.name}</span></a>`).join('\n')}
        </div>
      </div>
      <picture>
        <source type="image/avif" srcset="/assets/district/stockroom-760.avif 760w, /assets/district/stockroom.avif 1536w" sizes="(max-width: 799px) 91vw, (min-width: 1400px) 650px, 47vw">
        <img class="cover-scene" src="/assets/navy-district/stockclearance.webp" srcset="/assets/district/stockroom-760.webp 760w, /assets/navy-district/stockclearance.webp 1536w" sizes="(max-width: 799px) 91vw, (min-width: 1400px) 650px, 47vw" alt="Miniature stockroom with a team filling orders" width="1536" height="1024" fetchpriority="high">
      </picture>
    </div>
  </section>
  <section class="al-width directory-list" id="public-apps">
    <div class="al-kicker">Shopify App Store</div><h2 class="al-heading">Four apps for daily operations.</h2>
    <div class="app-grid">
      <!-- public-app-cards:start -->
      ${cards}
      <!-- public-app-cards:end -->
    </div>
  </section>
  <section class="in-progress"><div class="al-width" data-reveal>
     <div><div class="al-kicker">In development</div><h2 class="al-heading">What’s next?</h2><p>Get an email when an app launches.</p></div>
     <div>${catalog.unlistedApps.map((p) => `<a class="workflow-row" href="${esc(p.path)}"><div><strong>${esc(p.name)}</strong><p>${esc(p.status)}</p></div><span>${p.name === 'AccessShield' ? 'Accessibility' : 'Warranty claims'}</span></a>`).join('\n')}</div>
  </div></section>
</main>`;
function syncHomeOrganization(html) {
  let organizationCount = 0;
  const next = html.replace(
    /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g,
    (match, open, body, close) => {
      const schema = JSON.parse(body);
      if (schema['@type'] !== 'Organization') return match;
      organizationCount++;
      schema['@id'] = 'https://attahirlabs.com/#organization';
      schema.sameAs = ['https://apps.shopify.com/partners/attahir-labs'];
      schema.makesOffer = catalog.products.map((p) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'SoftwareApplication',
          name: p.name,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Shopify',
        },
        url: p.listing,
        price: String(Math.min(...p.plans.map((plan) => plan.price))),
        priceCurrency: catalog.currency,
      }));
      return (
        open +
        '\n' +
        JSON.stringify(schema, null, 2)
          .split('\n')
          .map((line) => '    ' + line)
          .join('\n') +
        '\n    ' +
        close
      );
    },
  );
  if (organizationCount !== 1) throw new Error('Homepage must have exactly one Organization schema');
  return next;
}
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (home.includes('data-design="navy-district"')) {
  write('index.html', syncHomeOrganization(syncNavyHome(home, catalog)));
} else if (home.includes('data-design="cinematic-commerce"')) {
  const updated = home
    .replace(
      /<!-- public-app-cards:start -->[\s\S]*?<!-- public-app-cards:end -->/,
      `<!-- public-app-cards:start -->\n${cinematicHomeCards(catalog.products)}\n<!-- public-app-cards:end -->`,
    )
    .replace(
      /<!-- upcoming-apps:start -->[\s\S]*?<!-- upcoming-apps:end -->/,
      `<!-- upcoming-apps:start -->\n${cinematicUpcomingApps(catalog.unlistedApps || [])}\n<!-- upcoming-apps:end -->`,
    )
    .replace(/\b\d+ public apps\b/g, `${catalog.products.length} public apps`);
  write('index.html', syncHomeOrganization(updated));
}
const hub = fs.readFileSync(path.join(root, 'apps/index.html'), 'utf8');
write(
  'apps/index.html',
  hub.replace(/<script>\s*[\s\S]*?<\/script>\s*/g, '').replace(/<main\b[\s\S]*?<\/main>/, hubMain),
);

// The full tutorial has already shown the workflow. Go directly to its listing.
for (const [slug, film] of [
  ['stockclearance', 'mark-down-one-shirt-size'],
  ['shelflife', 'which-lot-to-pick-first'],
]) {
  const product = catalog.products.find((p) => p.slug === slug);
  const file = `apps/${slug}/${film}/index.html`;
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  write(file, html.replace(/<a class="al-action [^"]*dark"[^>]*>[^<]*<\/a>\s*<\/main>/,
    `${cta(product, 'app_page_footer', true)}\n  </main>`));
}
