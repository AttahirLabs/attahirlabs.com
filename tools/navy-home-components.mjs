const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
// The product name leads to details. Each visible scene or card has one install action.
function installLink(p, tour = false) {
  const listing = `${p.listing}?utm_source=attahirlabs&utm_medium=website&utm_campaign=${p.slug}&utm_content=homepage_public_apps`;
  const label = tour ? 'Install on Shopify' : `Install ${p.name}`;
  const context = tour ? ` data-analytics-placement="hero" aria-label="${label} (${esc(p.name)})"` : '';
  return `<a class="${tour ? 'cta' : 'al-action'}"${context} href="${esc(listing)}" target="_blank" rel="noopener">${esc(label)}</a>`;
}

export function navyHomeAppInfo(p) {
  const route = `/apps/${p.slug}/`;
  const summary = p.homeSummary || p.summary;
  const actions = `<div class="app-actions">${installLink(p)}</div>`;
  const job = {
    stockclearance: 'Slow sellers',
    shelflife: 'Expiry dates',
    tariffshield: 'Import costs',
    storechronicle: 'Change history',
  }[p.slug];
  return `<div class="app-info" data-app="${esc(p.slug)}"><div class="app-title"><img loading="lazy" src="${esc(p.icon)}" width="50" height="50" alt=""><div><span>${job}</span><h3><a href="${route}">${esc(p.name)}</a></h3></div></div><p>${esc(summary)}</p>${actions}<small>Shopify App Store · ${p.slug === 'stockclearance' ? 'Free plan available' : 'Free'}</small></div>`;
}

export function navyUpcomingApps(products) {
  return `<p class="upcoming-links">${products.map((p) => `<a href="${esc(p.path)}"><span>${esc(p.name)}</span><small>${esc(p.status)}</small></a>`).join('')}</p>`;
}

export function syncNavyHome(html, catalog) {
  const slugs = [...html.matchAll(/<!-- navy-app:([a-z0-9-]+):start -->/g)].map((match) => match[1]);
  const expected = catalog.products.map((p) => p.slug);
  if (
    slugs.length !== expected.length ||
    new Set(slugs).size !== slugs.length ||
    expected.some((slug) => !slugs.includes(slug))
  ) {
    throw new Error('The navy homepage needs one product region for every public catalog app');
  }
  const bySlug = new Map(catalog.products.map((p) => [p.slug, p]));
  html = html.replace(/(<div class="[^"]+" data-install="([a-z0-9-]+)">)[\s\S]*?<\/div>/g, (_, open, slug) => {
    const product = bySlug.get(slug);
    if (!product) throw new Error(`Unknown public app in tour: ${slug}`);
    return `${open}${installLink(product, true)}</div>`;
  });
  for (const p of catalog.products) {
    const start = `<!-- navy-app:${p.slug}:start -->`;
    const end = `<!-- navy-app:${p.slug}:end -->`;
    const from = html.indexOf(start);
    const to = html.indexOf(end, from);
    if (to < 0) throw new Error(`Missing navy homepage product end marker: ${p.slug}`);
    html = html.slice(0, from) + `${start}\n${navyHomeAppInfo(p)}\n${end}` + html.slice(to + end.length);
  }
  if (!html.includes('<!-- upcoming-apps:start -->') || !html.includes('<!-- upcoming-apps:end -->')) {
    throw new Error('The navy homepage needs a separate upcoming-app region');
  }
  return html.replace(
    /<!-- upcoming-apps:start -->[\s\S]*?<!-- upcoming-apps:end -->/,
    `<!-- upcoming-apps:start -->\n${navyUpcomingApps(catalog.unlistedApps || [])}\n<!-- upcoming-apps:end -->`,
  );
}
