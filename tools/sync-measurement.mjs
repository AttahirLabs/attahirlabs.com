// Normalize every published HTML family after content generation. No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {publicPages} from './build-static.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const write = process.argv.includes('--write');
// Website product slugs can differ from their verified Shopify listing handles.
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data/public-apps.json'), 'utf8'));
const listingApps = new Map(catalog.products.map(product => {
  const listing = new URL(product.listing);
  if (listing.origin !== 'https://apps.shopify.com' || listing.username || listing.password || !/^\/[a-z0-9-]+$/.test(listing.pathname)) throw new Error('Invalid public listing: ' + product.slug);
  return [listing.pathname, product.slug];
}));
function surface(p) {
  if (p === '/404.html') return 'error';
  if (p === '/') return 'homepage';
  if (p === '/web-design/' || p === '/web-design/start/') return 'services';
  if (p === '/apps/') return 'apps_hub';
  if (p.startsWith('/apps/')) return 'app_page';
  if (p === '/blog/') return 'blog_hub';
  if (p.startsWith('/blog/')) return 'blog_article';
  if (p === '/duty/') return 'duty_calculator';
  if (p === '/duty/rates/') return 'duty_rates';
  if (p === '/shipping/') return 'shipping_calculator';
  if (p === '/tools/access-checker/') return 'access_checker';
  if (p === '/tools/') return 'tools_hub';
  if (p === '/contact.html') return 'contact';
  if (p.startsWith('/review/')) return 'review';
  if (['/privacy.html', '/terms.html', '/analytics-preferences/'].includes(p)) return 'legal';
  throw new Error('Add a reviewed surface for ' + p);
}
const catalogue = {};
let changed = 0;
function update(file, next) {
  if (fs.readFileSync(file, 'utf8') === next) return;
  changed++;
  if (write) fs.writeFileSync(file, next);
  else console.error('Measurement sync needed: ' + path.relative(root, file));
}
for (const file of publicPages(root)) {
  const relative = path.relative(root, file).split(path.sep).join('/');
  const publicPath = '/' + relative.replace(/(^|\/)index\.html$/, '$1');
  const html = fs.readFileSync(file, 'utf8');
  const disabled = publicPath === '/404.html' || publicPath === '/analytics-preferences/' || publicPath.startsWith('/review/') || /http-equiv=["']refresh["']/i.test(html);
  // Titles come only from reviewed source files, never dynamic document content.
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1].replace(/\s+/g, ' ').trim();
  if (!title || title.length > 200) throw new Error('Missing/bounded title: ' + relative);
  catalogue[publicPath] = { surface: surface(publicPath), title, ...(disabled ? { disabled: true } : {}) };
  let next = html.replace(/^[ \t]*<script\b[^>]*src=["'][^"']*(?:googletagmanager\.com\/gtag\/js|\/assets\/analytics\.js)[^"']*["'][^>]*>\s*<\/script>[ \t]*\n?/gim, '');
  // Tag only deliberate public App Store handoffs, never internal navigation or JSON-LD.
  next = next.replace(/(<a\b[^>]*\bhref=)(["'])([^"']+)(\2)/gi, (match, prefix, quote, href) => {
    let url;
    try { url = new URL(href.replaceAll('&amp;', '&')); } catch { return match; }
    if (url.origin !== 'https://apps.shopify.com' || url.username || url.password) return match;
    const app = listingApps.get(url.pathname.replace(/\/$/, ''));
    if (!app) return match;
    const content = publicPath.startsWith('/blog/') ? 'blog_cta'
      : ['/duty/', '/shipping/'].includes(publicPath) ? 'tool_cta'
      : publicPath === '/' ? 'homepage_public_apps'
      : publicPath === '/apps/' ? 'apps_hub_hero' : 'app_page_cta';
    const defaults = { utm_source: 'attahirlabs', utm_medium: 'website', utm_campaign: app, utm_content: content };
    let added = false;
    for (const [key, value] of Object.entries(defaults)) if (!url.searchParams.has(key)) { url.searchParams.set(key, value); added = true; }
    return added ? prefix + quote + url.href.replaceAll('&', '&amp;') + quote : match;
  });
  next = next.replace(/^[ \t]*<script\b[^>]*>([\s\S]*?)<\/script>[ \t]*\n?/gim, (match, body) => /gtag\(['"]config['"],\s*['"]G-8QRJWWVMRZ/.test(body) ? '' : match);
  // Preserve existing API origins while allowing GA's documented non-ad collection endpoints.
  next = next.replace(/(<meta\b[^>]*http-equiv="Content-Security-Policy"[^>]*content=")([^"]+)("[^>]*>)/i, (match, start, policy, end) => {
    const updated = policy.replace(/connect-src\s+([^;]+)/, (_, values) => {
      const origins = new Set(values.trim().split(/\s+/));
      origins.delete('https://www.google-analytics.com');
      for (const origin of ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://www.googletagmanager.com']) origins.add(origin);
      return 'connect-src ' + [...origins].join(' ');
    });
    return start + updated + end;
  });
  const deferred=['/','/blog/','/apps/','/apps/stockclearance/'].includes(publicPath)?' defer fetchpriority="low"':' defer';
  const tag = '    <script src="/assets/analytics.js"' + (disabled ? ' data-analytics-transport="disabled"' : deferred) + '></script>';
  // A meta CSP must take effect before scripts execute. Charset stays early too.
  const before = next.match(/<meta\b[^>]*http-equiv="Content-Security-Policy"[^>]*>/i)?.[0]
    || next.match(/<meta\b[^>]*charset=[^>]*>/i)?.[0];
  // Place the low-priority tag after the shared page transition script. Otherwise
  // the browser must wait for it before running that render-blocking script.
  const navigation = next.match(/<script defer blocking="render" src="\/assets\/district\/site\.js[^"]*"><\/script>/)?.[0];
  if (tag.includes('fetchpriority="low"') && navigation) next = next.replace(navigation, navigation + '\n' + tag);
  else if (before) next = next.replace(before, before + '\n' + tag);
  else next = next.replace(/(<head\b[^>]*>\s*\n)/i, '$1' + tag + '\n');
  update(file, next);
}
const assetPath = path.join(root, 'assets/analytics.js');
const asset = fs.readFileSync(assetPath, 'utf8');
const publicListings = Object.fromEntries([...listingApps].map(([pathname, slug]) => [pathname.slice(1), slug]));
update(assetPath, asset
  .replace(/  \/\/ BEGIN GENERATED PAGES[^\n]*\n[\s\S]*?  \/\/ END GENERATED PAGES/, '  // BEGIN GENERATED PAGES (tools/sync-measurement.mjs)\n  const pages = Object.freeze(' + JSON.stringify(catalogue, null, 2) + ');\n  // END GENERATED PAGES')
  .replace(/  \/\/ BEGIN GENERATED LISTINGS[^\n]*\n[\s\S]*?  \/\/ END GENERATED LISTINGS/, '  // BEGIN GENERATED LISTINGS (tools/sync-measurement.mjs)\n  const listingApps = Object.freeze(' + JSON.stringify(publicListings, null, 2) + ');\n  // END GENERATED LISTINGS'));
if (changed && !write) process.exitCode = 1;
console.log(`${Object.keys(catalogue).length} HTML pages checked; ${changed} files ${write ? 'updated' : 'need updates'}.`);
