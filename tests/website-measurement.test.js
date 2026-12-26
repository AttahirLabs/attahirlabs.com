const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');
(async () => {
const {publicPages} = await import(pathToFileURL(path.join(root,'tools/build-static.mjs')));
const source = fs.readFileSync(path.join(root, 'assets/analytics.js'), 'utf8');
const api = require('../assets/analytics.js');
const sync = spawnSync(process.execPath, ['tools/sync-measurement.mjs'], { cwd: root, encoding: 'utf8' });
assert.equal(sync.status, 0, sync.stdout + sync.stderr);

const files = publicPages(root);
assert.ok(files.every(file => !/(?:^|\/)(?:review|prototypes|releases|tests|data)(?:\/|$)/.test(path.relative(root,file).split(path.sep).join('/'))), 'measurement walks exactly the published pages');
assert.ok(files.length > 80, 'exercise every actual HTML family, not a fixed sample');
const familyCounts = {};
const publicLinks = [];
for (const file of files) {
  const relative = path.relative(root, file).replaceAll(path.sep, '/');
  const html = fs.readFileSync(file, 'utf8');
  const publicPath = '/' + relative.replace(/(^|\/)index\.html$/, '$1');
  assert.equal(api.canonicalPath(publicPath), publicPath, relative + ' has a bounded canonical source');
  const scripts = [...html.matchAll(/<script\b[^>]*src="\/assets\/analytics\.js"[^>]*><\/script>/g)];
  assert.equal(scripts.length, 1, relative + ' loads the bootstrap exactly once');
  assert.ok(scripts[0].index < html.indexOf('</head>'), relative + ' checks QA before any automatic sends');
  assert.doesNotMatch(html, /googletagmanager\.com\/gtag|gtag\(['"]config/, relative + ' must not bypass the bootstrap');
  const policyTag = html.match(/<meta\b[^>]*http-equiv="Content-Security-Policy"[^>]*>/i);
  if (policyTag) {
    assert.ok(policyTag.index < scripts[0].index, relative + ' applies CSP before bootstrap execution');
    const connect = policyTag[0].match(/connect-src ([^;]+)/)?.[1];
    if (connect) for (const origin of ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://www.googletagmanager.com']) assert.ok(connect.split(' ').includes(origin), relative + ' permits non-ad GA collection: ' + origin);
  }
  familyCounts[relative.split('/')[0]] = (familyCounts[relative.split('/')[0]] || 0) + 1;
  for (const match of html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)) {
    const app = api.appFromLink(match[1].replaceAll('&amp;', '&'));
    if (app) publicLinks.push({ app, href: match[1], publicPath });
  }
}
for (const family of ['index.html', 'apps', 'blog', 'duty', 'shipping', 'tools', 'analytics-preferences', 'contact.html', 'privacy.html', 'terms.html', 'web-design']) assert.ok(familyCounts[family], family);
assert.deepEqual([...new Set(publicLinks.map(x => x.app))].sort(), ['shelflife', 'stockclearance', 'storechronicle', 'tariffshield']);
assert.ok(publicLinks.length > 40, 'exercise the actual published App Store CTAs');
for (const link of publicLinks) {
  const url = new URL(link.href.replaceAll('&amp;', '&'));
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
    assert.equal(url.searchParams.getAll(key).length, 1, link.publicPath + ' has one ' + key);
  }
  assert.equal(url.searchParams.get('utm_campaign'), link.app);
  assert.equal(Object.keys(api.safeCampaign(url.search)).length, 4, link.publicPath + ' uses the approved campaign vocabulary');
}

function browser(options = {}) {
  const listeners = {};
  const windowListeners = {};
  const scripts = [];
  const doc = {
    readyState: options.loading ? 'loading' : 'complete',
    referrer: options.referrer || '',
    head: { appendChild: script => scripts.push(script) },
    createElement: () => ({}),
    addEventListener(name, fn) { (listeners[name] ||= []).push(fn); }
  };
  const window = {
    document: doc,
    addEventListener(name, fn) { (windowListeners[name] ||= []).push(fn); },
    location: { protocol: 'https:', hostname: 'attahirlabs.com', port: '', pathname: options.path || '/', search: options.search || '', ...options.location },
    localStorage: { getItem: () => options.storage || null },
    ...options.flags
  };
  const context = vm.createContext({ window, URL, URLSearchParams });
  vm.runInContext(source, context);
  return {
    window, doc, scripts, context,
    events: () => (window.dataLayer || []).map(x => Array.from(x)).filter(x => x[0] === 'event'),
    dispatch(name, event = {}) { (listeners[name] || []).forEach(fn => fn(event)); },
    dispatchWindow(name, event = {}) { (windowListeners[name] || []).forEach(fn => fn(event)); },
    listeners, windowListeners
  };
}
function target(href, ancestors = [], data = {}) {
  const anchor = {
    dataset: data,
    getAttribute: key => key === 'href' ? href : null,
    closest(selector) {
      if (selector === 'a[href]') return this;
      if (selector === '[data-analytics-event]') return data.analyticsEvent ? this : null;
      return selector.split(',').map(x => x.trim()).some(x => ancestors.includes(x)) ? {} : null;
    }
  };
  return { closest: selector => anchor.closest(selector) }; // A nested span/text wrapper.
}
const clean = browser({
  path: '/apps/shelflife/', search: '?email=private@example.com&shop=secret.myshopify.com&utm_source=google&utm_medium=organic&utm_campaign=shelflife&utm_content=app_page_hero&gclid=secret',
  referrer: 'https://www.google.com/search?q=private@example.com#secret'
});
assert.equal(clean.scripts.length, 1);
assert.equal(clean.events().filter(x => x[1] === 'page_view').length, 1);
assert.equal(clean.events()[0][2].environment, 'production');
assert.equal(clean.events()[0][2].classification_source, 'unclassified');
const context = clean.events()[0][2];
assert.equal(context.page_location, 'https://attahirlabs.com/apps/shelflife/');
assert.equal(context.page_referrer, 'https://www.google.com/');
assert.equal(context.traffic_class, 'unclassified');
assert.equal(context.campaign_source, 'google');
assert.equal(context.campaign_medium, 'organic');
assert.equal(context.campaign_name, 'shelflife');
assert.equal(context.campaign_content, 'app_page_hero');
assert.doesNotMatch(JSON.stringify(clean.window.dataLayer), /private|secret|gclid|myshopify/);
assert.ok(clean.window.dataLayer.some(x => x[0] === 'config' && x[2].send_page_view === false));
assert.equal(clean.listeners.keydown, undefined, 'native keyboard activation produces a click; no second keyboard listener');
clean.dispatch('click', { detail: 0, target: target('https://apps.shopify.com/shelflife', ['.hero']) });
assert.equal(clean.events().filter(x => x[1] === 'app_store_outbound').length, 1);
const referral = clean.events().at(-1)[2];
assert.equal(referral.app_name, 'shelflife');
assert.equal(referral.placement, 'hero');
assert.equal(referral.surface, 'app_page');
assert.equal(referral.destination_type, 'shopify_app_store');
assert.doesNotMatch(JSON.stringify(referral), /link_url|href|email/);
clean.window.AttahirAnalytics.bindDom(clean.doc, clean.window.location);
vm.runInContext(source, clean.context);
clean.dispatch('click', { target: target('https://apps.shopify.com/shelflife', [], { analyticsEvent: 'app_store_outbound' }) });
assert.equal(clean.events().filter(x => x[1] === 'app_store_outbound').length, 2, 'duplicate includes/binds do not duplicate an activation; a second intentional click still counts');
assert.equal(clean.scripts.length, 1);
assert.equal(clean.events().filter(x => x[1] === 'page_view').length, 1);
assert.equal(clean.windowListeners.storage.length, 1, 'duplicate includes cannot bind opt-out synchronization twice');
assert.equal(clean.windowListeners.pageshow.length, 1);

for (const href of ['/contact.html', 'https://attahirlabs.com/contact', 'mailto:support@attahirlabs.com?subject=private@example.com']) {
  const runtime = browser({ path: '/apps/storechronicle/' });
  runtime.dispatch('click', { target: target(href, ['.hero'], { analyticsEvent: 'contact_intent' }) });
  const events = runtime.events().filter(x => x[1] === 'contact_intent');
  assert.equal(events.length, 1, 'annotated and unannotated contact intent emits once');
  assert.equal(events[0][2].app_name, 'storechronicle');
  assert.doesNotMatch(JSON.stringify(events), /private|subject=|mailto:/);
}
for (const href of ['https://evil.example/contact.html', 'mailto:someone@example.com', 'javascript:alert(1)']) {
  const runtime = browser({ path: '/contact.html' });
  runtime.dispatch('click', { target: target(href) });
  assert.equal(runtime.events().filter(x => x[1] === 'contact_intent').length, 0);
}
for (const search of ['?from=access_checker&placement=result_cta', '?utm_source=attahirlabs&utm_medium=tool&utm_campaign=accessshield&utm_content=access_checker_result_cta']) {
  const runtime = browser({ path: '/apps/accessshield/', search });
  const landing = runtime.events().filter(x => x[1] === 'tool_referral_landed');
  assert.equal(landing.length, 1);
  assert.equal(landing[0][2].tool_name, 'access_checker');
  assert.equal(landing[0][2].campaign_source, undefined, 'an internal tool referral is not a new acquisition campaign');
  vm.runInContext(source, runtime.context);
  assert.equal(runtime.events().filter(x => x[1] === 'tool_referral_landed').length, 1);
}
for (const search of ['?from=access_checker&from=other&placement=result_cta', '?from=other&placement=result_cta']) {
  const runtime = browser({ path: '/apps/accessshield/', search });
  assert.equal(runtime.events().filter(x => x[1] === 'tool_referral_landed').length, 0);
}
for (const classification of ['internal', 'development', 'review', 'monitoring']) {
  const runtime = browser({ flags: { ATTAHIR_ANALYTICS_TRAFFIC_CLASS: classification } });
  assert.equal(runtime.events()[0][2].traffic_class, classification);
  assert.equal(runtime.events()[0][2].classification_source, 'browser_diagnostic_marker');
}
for (const classification of ['merchant', 'verified_merchant', 'private@example.com']) {
  const runtime = browser({ flags: { ATTAHIR_ANALYTICS_TRAFFIC_CLASS: classification } });
  assert.equal(runtime.events()[0][2].traffic_class, 'unclassified');
}

for (const link of publicLinks) {
  const runtime = browser({ path: link.publicPath });
  runtime.dispatch('click', { target: target(link.href.replaceAll('&amp;', '&'), ['.blog-app-cta']) });
  assert.equal(runtime.events().filter(x => x[1] === 'app_store_outbound').length, 1, link.publicPath + ' actual CTA emits once');
  assert.equal(runtime.events().at(-1)[2].app_name, link.app);
}
// The public product and the Shopify listing handle have different names.
const chronicleLinks = publicLinks.filter(link => link.app === 'storechronicle');
assert.ok(chronicleLinks.some(link => link.publicPath === '/'));
assert.ok(chronicleLinks.some(link => link.publicPath === '/apps/'));
assert.ok(chronicleLinks.some(link => link.publicPath === '/apps/storechronicle/'));
for (const link of chronicleLinks) {
  const url = new URL(link.href.replaceAll('&amp;', '&'));
  assert.equal(url.pathname, '/storechangelog');
  assert.equal(url.searchParams.get('utm_campaign'), 'storechronicle');
}
assert.equal(api.appFromLink('https://apps.shopify.com/storechangelog/'), 'storechronicle');
const chroniclePage = fs.readFileSync(path.join(root, 'apps/storechronicle/index.html'), 'utf8');
const chronicleHero = chroniclePage.match(/<section\b[^>]*class="([^"]*\bproduct-hero\b[^"]*)"[^>]*>([\s\S]*?)<\/section>/);
assert.ok(chronicleHero, 'exercise the actual generated product hero');
const chronicleHeroAncestors = chronicleHero[1].split(/\s+/).map(className => '.' + className);
assert.ok(!chronicleHeroAncestors.includes('.hero'), 'product hero must not rely on an invented .hero ancestor');
const chronicleHeroHref = [...chronicleHero[2].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)]
  .map(match => match[1].replaceAll('&amp;', '&')).find(href => api.appFromLink(href) === 'storechronicle');
assert.ok(chronicleHeroHref, 'the rendered hero must include the actual StoreChronicle listing CTA');
const chronicleHeroUrl = new URL(chronicleHeroHref);
assert.equal(chronicleHeroUrl.searchParams.get('utm_content'), 'app_page_hero');
const chronicle = browser({ path: '/apps/storechronicle/', search: '?utm_source=attahirlabs&utm_medium=website&utm_campaign=storechronicle&utm_content=app_page_hero' });
chronicle.dispatch('click', { detail: 0, target: target(chronicleHeroHref, chronicleHeroAncestors) });
const chronicleEvents = chronicle.events().filter(event => event[1] === 'app_store_outbound');
assert.equal(chronicleEvents.length, 1);
assert.equal(chronicleEvents[0][2].app_name, 'storechronicle');
assert.equal(chronicleEvents[0][2].campaign_name, 'storechronicle');
assert.equal(chronicleEvents[0][2].destination_type, 'shopify_app_store');
assert.equal(chronicleEvents[0][2].placement, 'hero');
assert.equal(chronicleEvents[0][2].campaign_content, chronicleHeroUrl.searchParams.get('utm_content'));
for (const [ancestors, placement] of [[['nav', '.page-hero'], 'nav'], [['footer'], 'footer'], [['.blog-app-cta'], 'article_footer'], [['.app-card'], 'app_card'], [['.app-info'], 'app_card'], [[], 'content']]) {
  const runtime = browser({ path: '/apps/storechronicle/' });
  runtime.dispatch('click', { target: target(chronicleHeroHref, ancestors) });
  assert.equal(runtime.events().find(event => event[1] === 'app_store_outbound')[2].placement, placement);
}
assert.equal(api.safeCampaign('?utm_campaign=storechangelog').campaign_name, undefined, 'listing handles do not create an alias acquisition campaign');
for (const href of ['http://apps.shopify.com/shelflife', 'https://apps.shopify.com.evil.example/shelflife', 'https://secret@apps.shopify.com/shelflife', 'https://apps.shopify.com/shelflife/reviews', 'https://apps.shopify.com/accessshield', 'https://apps.shopify.com/storechronicle', 'https://apps.shopify.com/storechangelog/reviews', 'https://apps.shopify.com/storechangelog-other', 'https://apps.shopify.com/%73torechangelog', 'https://apps.shopify.com.evil.example/storechangelog', 'https://secret@apps.shopify.com/storechangelog', 'https://apps.shopify.com:8443/storechangelog', 'javascript:alert(1)']) {
  assert.equal(api.appFromLink(href), null);
  clean.dispatch('click', { target: target(href) });
}
assert.equal(clean.events().filter(x => x[1] === 'app_store_outbound').length, 2);
clean.dispatch('click', { defaultPrevented: true, target: target('https://apps.shopify.com/tariffshield') });
assert.equal(clean.events().filter(x => x[1] === 'app_store_outbound').length, 2);

for (const options of [
  { flags: { ATTAHIR_ANALYTICS_DISABLED: true } },
  { flags: { 'ga-disable-G-8QRJWWVMRZ': true } },
  { flags: { ATTAHIR_ANALYTICS_CONSENT: 'denied' } },
  { storage: 'true' },
  { location: { hostname: 'localhost' } },
  { location: { hostname: 'preview.pages.dev' } },
  { location: { protocol: 'http:' } },
  { location: { port: '8080' } },
  { path: '/email/private@example.com' },
  { path: '/tools/access-checker/' },
  { path: '/analytics-preferences/' },
  { path: '/review/japan-duty-image-candidates/' }
]) {
  const runtime = browser(options);
  runtime.window.AttahirAnalytics.emit('tool_started', { surface: 'shipping_calculator', tool_name: 'shipping_calculator' });
  runtime.dispatch('click', { target: target('https://apps.shopify.com/shelflife') });
  assert.equal(runtime.scripts.length, 0, JSON.stringify(options));
  assert.equal(runtime.events().length, 0, JSON.stringify(options));
}
const lateDenied = browser();
lateDenied.window.ATTAHIR_ANALYTICS_DISABLED = true;
lateDenied.dispatch('click', { target: target('https://apps.shopify.com/shelflife') });
assert.equal(lateDenied.events().length, 1, 'explicit events honor a later preinit-flag change too');
const runtimeDisabled = browser();
runtimeDisabled.window.AttahirAnalytics.disable({ persist: true });
assert.equal(runtimeDisabled.window['ga-disable-G-8QRJWWVMRZ'], true, 'runtime disable invokes the Google SDK opt-out flag');
runtimeDisabled.dispatch('click', { target: target('https://apps.shopify.com/shelflife') });
assert.equal(runtimeDisabled.events().length, 1);
const unreadableFreshVisit = browser({ flags: { localStorage: storage('true', ['get']) } });
unreadableFreshVisit.dispatch('click', { target: target('https://apps.shopify.com/shelflife') });
unreadableFreshVisit.window.AttahirAnalytics.emit('tool_started', { surface: 'shipping_calculator', tool_name: 'shipping_calculator' });
assert.equal(unreadableFreshVisit.scripts.length, 0, 'a fresh production page cannot load the SDK when its saved opt-out is unreadable');
assert.equal(unreadableFreshVisit.events().length, 0, 'unreadable preference storage suppresses both initial and subsequent owned sends');
for (const origin of ['https://claude.ai', 'https://gemini.google.com']) {
  const referred = browser({ referrer: origin + '/private-conversation?email=secret@example.com' });
  assert.equal(referred.events()[0][2].page_referrer, origin + '/');
  assert.doesNotMatch(JSON.stringify(referred.window.dataLayer), /private-conversation|secret@example/);
}
assert.deepEqual(api.safeCampaign('?utm_source=google&utm_source=google&utm_campaign=private@example.com&utm_medium=email'), { campaign_medium: 'email' });
for (const input of ['https://merchant.myshopify.com/?secret', 'https://private@www.google.com/q', 'http://www.google.com/', 'https://127.0.0.1/private', 'https://unknown.example/?private', 'not a url']) assert.equal(api.safeReferrer(input), '');
assert.equal(api.safeReferrer('https://attahirlabs.com/contact.html?email=secret#secret'), 'https://attahirlabs.com/');
for (const path of ['/duty/index.html', '/shipping/index.html']) {
  const alias = browser({ path });
  assert.equal(alias.events().filter(x => x[1] === 'surface_viewed').length, 1, path);
  assert.doesNotMatch(alias.events()[0][2].page_location, /index.html/);
}
for (const path of ['/contact', '/contact/', '/privacy', '/terms']) {
  const alias = browser({ path });
  assert.equal(alias.events().filter(x => x[1] === 'page_view').length, 1, path);
  assert.equal(alias.events()[0][2].page_path, path.replace(/\/$/, '') + '.html');
}
const loading = browser({ loading: true, path: '/shipping/' });
assert.equal(loading.events().filter(x => x[1] === 'page_view').length, 1);
loading.dispatch('DOMContentLoaded');
loading.dispatch('DOMContentLoaded');
assert.equal(loading.events().filter(x => x[1] === 'surface_viewed').length, 1);
assert.equal(loading.events().filter(x => /^tool_(started|completed|failed)$/.test(x[1])).length, 0, 'loading a calculator never fabricates a tool attempt');

const preferenceSource = fs.readFileSync(path.join(root, 'assets/analytics-preferences.js'), 'utf8');
const preferenceHtml = fs.readFileSync(path.join(root, 'analytics-preferences/index.html'), 'utf8');
assert.match(fs.readFileSync(path.join(root, 'privacy.html'), 'utf8'), /href="\/analytics-preferences\/"/);
assert.match(preferenceHtml, /data-analytics-transport="disabled"/);
assert.match(preferenceHtml, /script-src 'self';/);
assert.doesNotMatch(preferenceHtml, /<form\b|<input\b|<textarea\b/i, 'preferences has no fields to collect or submit');
assert.doesNotMatch(preferenceSource, /(?:fetch\s*\(|sendBeacon|gtag\s*\(|\.emit\s*\(|location\.|\.referrer|\.cookie|addEventListener\(['"](?:input|change|keydown|keyup))/, 'preference controls must not collect raw inputs or send telemetry');

function storage(initial, failures = []) {
  const values = new Map(initial === undefined ? [] : [['attahir.analytics.disabled', initial]]);
  const operations = [];
  return {
    operations,
    getItem(key) { operations.push(['get', key]); if (failures.includes('get')) throw Error('denied'); return values.get(key) ?? null; },
    setItem(key, value) { operations.push(['set', key]); if (failures.includes('set')) throw Error('denied'); values.set(key, value); },
    removeItem(key) { operations.push(['remove', key]); if (failures.includes('remove')) throw Error('denied'); values.delete(key); }
  };
}
function preferences(saved, options = {}) {
  const runtime = browser({ path: '/analytics-preferences/', ...options, flags: { localStorage: saved } });
  const elements = {};
  for (const id of ['analytics-preference-status', 'analytics-turn-off', 'analytics-turn-on']) {
    elements[id] = { dataset: {}, attributes: {}, listeners: {}, textContent: '', setAttribute(name, value) { this.attributes[name] = value; }, addEventListener(name, callback) { this.listeners[name] = callback; } };
  }
  runtime.doc.getElementById = id => elements[id];
  vm.runInContext(preferenceSource, runtime.context);
  return { ...runtime, elements, click: id => elements[id].listeners.click(), status: () => elements['analytics-preference-status'] };
}
for (const hostname of ['attahirlabs.com', 'www.attahirlabs.com']) {
  for (const path of ['/analytics-preferences/', '/analytics-preferences', '/analytics-preferences/index.html']) {
    const runtime = preferences(storage(), { path, location: { hostname } });
    assert.equal(runtime.scripts.length, 0, 'first preferences visit without any opt-out cannot load SDK: ' + hostname + path);
    assert.equal(runtime.events().length, 0);
    assert.equal(runtime.status().dataset.preference, 'on');
  }
}
const saved = storage();
const alreadyOpen = browser({ flags: { localStorage: saved } });
const restored = browser({ flags: { localStorage: saved } });
assert.equal(alreadyOpen.scripts.length, 1, 'cross-tab test starts with a loaded SDK');
assert.equal(restored.scripts.length, 1, 'restoration test starts with a loaded SDK');
for (const event of [
  { key: 'unrelated', newValue: 'true', storageArea: saved },
  { key: 'attahir.analytics.disabled', newValue: 'true', storageArea: storage() },
  { key: 'attahir.analytics.disabled', newValue: null, storageArea: saved }
]) alreadyOpen.dispatchWindow('storage', event);
assert.notEqual(alreadyOpen.window['ga-disable-G-8QRJWWVMRZ'], true, 'unrelated keys, session storage and removal do not disable an eligible page');
const choices = preferences(saved);
choices.click('analytics-turn-off');
assert.equal(choices.status().dataset.preference, 'off');
assert.match(choices.status().textContent, /^Saved\./);
assert.equal(choices.elements['analytics-turn-off'].attributes['aria-pressed'], 'true');
assert.equal(saved.getItem('attahir.analytics.disabled'), 'true');
assert.equal(choices.window['ga-disable-G-8QRJWWVMRZ'], true);
assert.equal(choices.scripts.length, 0);
assert.equal(choices.events().length, 0);
alreadyOpen.dispatchWindow('storage', { key: 'attahir.analytics.disabled', newValue: 'true', storageArea: saved });
restored.dispatchWindow('pageshow', { persisted: true });
for (const runtime of [alreadyOpen, restored]) {
  assert.equal(runtime.window['ga-disable-G-8QRJWWVMRZ'], true, 'saved off reaches already-loaded and restored SDKs');
  runtime.dispatch('click', { target: target('https://apps.shopify.com/shelflife') });
  assert.equal(runtime.events().length, 1, 'synchronizing off stops subsequent owned sends');
}
const optedOutVisit = browser({ flags: { localStorage: saved } });
optedOutVisit.dispatch('click', { target: target('https://apps.shopify.com/shelflife') });
assert.equal(optedOutVisit.scripts.length, 0, 'saved preference suppresses first initialization on next production document');
assert.equal(optedOutVisit.events().length, 0);
const returnToPreferences = preferences(saved);
assert.equal(returnToPreferences.status().dataset.preference, 'off', 'saved state survives a fresh preferences document');
returnToPreferences.click('analytics-turn-on');
assert.equal(returnToPreferences.status().dataset.preference, 'on');
assert.equal(saved.getItem('attahir.analytics.disabled'), null);
assert.equal(returnToPreferences.events().length, 0, 'turning on never sends from preferences itself');
assert.equal(returnToPreferences.scripts.length, 0);
for (const runtime of [alreadyOpen, restored]) {
  runtime.dispatchWindow('storage', { key: 'attahir.analytics.disabled', newValue: null, storageArea: saved });
  runtime.dispatchWindow('pageshow', { persisted: true });
  assert.equal(runtime.window['ga-disable-G-8QRJWWVMRZ'], true, 'turning on cannot reactivate a loaded or restored SDK');
  runtime.dispatch('click', { target: target('https://apps.shopify.com/shelflife') });
  assert.equal(runtime.events().length, 1);
  assert.equal(runtime.scripts.length, 1, 'no second SDK or pageview during preference synchronization');
}
const allowedVisit = browser({ flags: { localStorage: saved } });
assert.equal(allowedVisit.events().filter(x => x[1] === 'page_view').length, 1, 'only the later eligible page resumes normal collection');
assert.equal(allowedVisit.scripts.length, 1);
assert.ok(saved.operations.every(([, key]) => key === 'attahir.analytics.disabled'), 'no other storage data is inspected or changed');
const unreadableRestore = browser();
unreadableRestore.window.localStorage = storage(undefined, ['get']);
unreadableRestore.dispatchWindow('pageshow', { persisted: true });
assert.equal(unreadableRestore.window['ga-disable-G-8QRJWWVMRZ'], true, 'a restored page fails closed if the saved choice cannot be read');
const deniedStorageEvent = browser();
Object.defineProperty(deniedStorageEvent.window, 'localStorage', { get() { throw Error('denied'); } });
deniedStorageEvent.dispatchWindow('storage', { key: 'attahir.analytics.disabled', newValue: 'true', storageArea: saved });
assert.equal(deniedStorageEvent.window['ga-disable-G-8QRJWWVMRZ'], true, 'a relevant off event fails closed when storage becomes inaccessible');
for (const [initial, failures, action] of [[undefined, ['get'], 'analytics-turn-off'], [undefined, ['set'], 'analytics-turn-off'], ['true', ['remove'], 'analytics-turn-on']]) {
  const runtime = preferences(storage(initial, failures));
  runtime.click(action);
  assert.equal(runtime.status().dataset.preference, 'unavailable');
  assert.doesNotMatch(runtime.status().textContent, /^Saved\./, 'failed persistence must never claim it saved');
  assert.match(runtime.status().textContent, /could not save or read/);
  assert.equal(runtime.scripts.length, 0);
  assert.equal(runtime.events().length, 0);
}
console.log(`Website measurement: ${files.length} HTML pages and ${publicLinks.length} live CTA hrefs verified; privacy, QA, keyboard/nested clicks and duplication checks passed.`);

const serviceVisit = browser({ path: '/web-design/' });
assert.equal(serviceVisit.events()[0][2].surface, 'services');
serviceVisit.dispatch('click', { target: target('mailto:support@attahirlabs.com?subject=Website%20project%20enquiry', ['.service-inquiry']) });
const serviceIntent = serviceVisit.events().filter(x => x[1] === 'contact_intent');
assert.equal(serviceIntent.length, 1);
assert.equal(serviceIntent[0][2].surface, 'services');
assert.ok(!JSON.stringify(serviceIntent).includes('Website%20project'), 'email subject stays out of event payloads');

})().catch(error => { console.error(error);process.exitCode=1; });
