(function (root, factory) {
  // A repeated script include must not initialize GA or bind clicks twice.
  if (root.document && root.AttahirAnalytics) return;
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AttahirAnalytics = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  const MEASUREMENT_ID = 'G-8QRJWWVMRZ';
  const OPT_OUT_STORAGE_KEY = 'attahir.analytics.disabled';
  const VERSION = 'website-v2';
  // BEGIN GENERATED PAGES (tools/sync-measurement.mjs)
  const pages = Object.freeze({
  "/404.html": {
    "surface": "error",
    "title": "Page not found | Attahir Labs",
    "disabled": true
  },
  "/analytics-preferences/": {
    "surface": "legal",
    "title": "Analytics Preferences | Attahir Labs",
    "disabled": true
  },
  "/apps/accessshield/": {
    "surface": "app_page",
    "title": "AccessShield | Shopify accessibility checks in development"
  },
  "/apps/": {
    "surface": "apps_hub",
    "title": "Shopify Apps for Store Operations | Attahir Labs"
  },
  "/apps/shelflife/": {
    "surface": "app_page",
    "title": "ShelfLife | Expiry dates and batch tracking for Shopify"
  },
  "/apps/shelflife/which-lot-to-pick-first/": {
    "surface": "app_page",
    "title": "Which lot should you pick first on Shopify? | ShelfLife"
  },
  "/apps/stockclearance/": {
    "surface": "app_page",
    "title": "Shopify Dead Stock &amp; Automatic Markdowns | StockClearance"
  },
  "/apps/stockclearance/mark-down-one-shirt-size/": {
    "surface": "app_page",
    "title": "Can I mark down one shirt size on Shopify? | StockClearance"
  },
  "/apps/storechronicle/": {
    "surface": "app_page",
    "title": "StoreChronicle | Shopify change history and price tracking"
  },
  "/apps/tariffshield/": {
    "surface": "app_page",
    "title": "TariffShield | Import costs and margins for Shopify"
  },
  "/apps/warrantytracker/": {
    "surface": "app_page",
    "title": "WarrantyTracker | Shopify warranty tracking in development"
  },
  "/blog/ada-accessibility-lawsuits-2026-what-shopify-merchants-need-to-know/": {
    "surface": "blog_article",
    "title": "ADA website lawsuits and Shopify stores | Attahir Labs"
  },
  "/blog/amazon-fba-landed-cost-guide/": {
    "surface": "blog_article",
    "title": "How to calculate landed cost for Amazon FBA | Attahir Labs"
  },
  "/blog/at-home-ceo-transition-dead-stock-lessons-shopify-2026/": {
    "surface": "blog_article",
    "title": "At Home’s reset and the risk of dead stock | Attahir Labs"
  },
  "/blog/best-shopify-dead-stock-apps/": {
    "surface": "blog_article",
    "title": "Four Shopify apps for clearing dead stock | Attahir Labs"
  },
  "/blog/canada-canned-vegetable-safeguard-tariff-2026/": {
    "surface": "blog_article",
    "title": "Canada’s safeguard on canned vegetables | Attahir Labs"
  },
  "/blog/canada-surtax-on-chinese-goods-2026/": {
    "surface": "blog_article",
    "title": "Canadian surtaxes on goods from China | Attahir Labs"
  },
  "/blog/cbp-tariff-refund-portal-live/": {
    "surface": "blog_article",
    "title": "CBP tariff refunds and the CAPE process | Attahir Labs"
  },
  "/blog/cusma-usmca-guide/": {
    "surface": "blog_article",
    "title": "CUSMA and USMCA origin checks for merchants | Attahir Labs"
  },
  "/blog/customs-broker-due-diligence-checklist-for-shopify-merchants/": {
    "surface": "blog_article",
    "title": "How to vet a customs broker for your Shopify store | Attahir Labs"
  },
  "/blog/customs-broker-shopify/": {
    "surface": "blog_article",
    "title": "How to find a customs broker for a Shopify store | Attahir Labs"
  },
  "/blog/ddp-vs-duties-at-checkout-for-shopify-how-merchants-actually-handle-import-charges/": {
    "surface": "blog_article",
    "title": "DDP and collecting duties at Shopify checkout | Attahir Labs"
  },
  "/blog/de-minimis-threshold-2026/": {
    "surface": "blog_article",
    "title": "What the 2026 U.S. de minimis ruling addressed | Attahir Labs"
  },
  "/blog/dead-stock-clearance-q2-2026/": {
    "surface": "blog_article",
    "title": "How to clear dead stock after a slow quarter | Attahir Labs"
  },
  "/blog/dead-stock-prevention-guide-shopify-slow-movers/": {
    "surface": "blog_article",
    "title": "How do I avoid dead stock on my Shopify store? | Attahir Labs"
  },
  "/blog/dead-stock-prevention-guide-stockclearance-tie-in/": {
    "surface": "blog_article",
    "title": "Guide moved | Attahir Labs",
    "disabled": true
  },
  "/blog/doj-ada-website-accessibility-deadline-2026/": {
    "surface": "blog_article",
    "title": "Which ADA web deadlines apply to Shopify stores? | Attahir Labs"
  },
  "/blog/eu-low-value-import-duty-changes-2026/": {
    "surface": "blog_article",
    "title": "The EU’s €3 duty on low-value imports | Attahir Labs"
  },
  "/blog/eu-tariff-rates-importing-to-europe-2026/": {
    "surface": "blog_article",
    "title": "How to look up EU import duties | Attahir Labs"
  },
  "/blog/gamestop-retro-inventory-playbook-2026/": {
    "surface": "blog_article",
    "title": "Collectible or dead stock? A lesson from GameStop | Attahir Labs"
  },
  "/blog/guitar-center-turnaround-dead-stock-lessons-shopify-2026/": {
    "surface": "blog_article",
    "title": "Guitar Center and the cost of too much choice | Attahir Labs"
  },
  "/blog/home-retail-dead-stock-2026/": {
    "surface": "blog_article",
    "title": "How to review slow-moving home goods | Attahir Labs"
  },
  "/blog/how-to-calculate-landed-cost/": {
    "surface": "blog_article",
    "title": "How to calculate landed cost per unit | Attahir Labs"
  },
  "/blog/how-to-find-a-customs-broker/": {
    "surface": "blog_article",
    "title": "Guide moved | Attahir Labs",
    "disabled": true
  },
  "/blog/how-to-handle-product-recalls-on-shopify/": {
    "surface": "blog_article",
    "title": "How to handle a product recall on Shopify | Attahir Labs"
  },
  "/blog/how-to-track-who-changed-a-shopify-product-and-why-shopify-s-native-logs-fall-short/": {
    "surface": "blog_article",
    "title": "How to see who changed a product in Shopify | Attahir Labs"
  },
  "/blog/hts-code-lookup/": {
    "surface": "blog_article",
    "title": "How to look up a U.S. HTS code | Attahir Labs"
  },
  "/blog/hts-code-reclassification-tariff-margin/": {
    "surface": "blog_article",
    "title": "How an HTS change can affect your margin | Attahir Labs"
  },
  "/blog/import-duty-from-india-to-us/": {
    "surface": "blog_article",
    "title": "Importing from India to the U.S. | Attahir Labs"
  },
  "/blog/import-duty-from-japan-to-us-2026/": {
    "surface": "blog_article",
    "title": "How to check U.S. duty on imports from Japan | Attahir Labs"
  },
  "/blog/import-duty-from-mexico-to-us-2026/": {
    "surface": "blog_article",
    "title": "U.S. duty on imports from Mexico | Attahir Labs"
  },
  "/blog/import-duty-from-vietnam-to-us/": {
    "surface": "blog_article",
    "title": "U.S. duty checks for apparel from Vietnam | Attahir Labs"
  },
  "/blog/": {
    "surface": "blog_hub",
    "title": "Shopify guides for store owners | Attahir Labs"
  },
  "/blog/is-shopify-ada-compliant-2026/": {
    "surface": "blog_article",
    "title": "Is a Shopify store accessible by default? | Attahir Labs"
  },
  "/blog/post-holiday-overstock-shopify/": {
    "surface": "blog_article",
    "title": "How to clear post-holiday overstock on Shopify | Attahir Labs"
  },
  "/blog/product-batch-tracking-and-fefo-for-shopify/": {
    "surface": "blog_article",
    "title": "Product batch tracking and FEFO for Shopify | Attahir Labs"
  },
  "/blog/product-expiry-date-management-shopify/": {
    "surface": "blog_article",
    "title": "How to track product expiry dates in Shopify | Attahir Labs"
  },
  "/blog/proposed-section-301-forced-labor-tariffs-2026/": {
    "surface": "blog_article",
    "title": "Section 301 forced-labor measures in July 2026 | Attahir Labs"
  },
  "/blog/quartz-countertop-tariffs-2026/": {
    "surface": "blog_article",
    "title": "U.S. quartz surface imports and filing facts | Attahir Labs"
  },
  "/blog/qvc-bankruptcy-stock-clearance-2026/": {
    "surface": "blog_article",
    "title": "QVC and the difference between sales and cash | Attahir Labs"
  },
  "/blog/retail-bankruptcies-dead-stock-warning-2026/": {
    "surface": "blog_article",
    "title": "Retail bankruptcies and the warning signs in stock | Attahir Labs"
  },
  "/blog/saks-global-inventory-forecast-shopify-dead-stock-2026/": {
    "surface": "blog_article",
    "title": "How to test an inventory forecast against sales | Attahir Labs"
  },
  "/blog/saks-global-inventory-lessons-shopify-2026/": {
    "surface": "blog_article",
    "title": "Saks Global and the cost of a missed delivery | Attahir Labs"
  },
  "/blog/saks-simon-rent-settlement-inventory-lessons-shopify-2026/": {
    "surface": "blog_article",
    "title": "What a rent dispute reveals about inventory risk | Attahir Labs"
  },
  "/blog/schedule-shopify-markdowns-with-a-minimum-price/": {
    "surface": "blog_article",
    "title": "How to set a minimum price for Shopify markdowns | Attahir Labs"
  },
  "/blog/section-232-full-value-tariffs-on-steel-aluminum-and-copper-goods/": {
    "surface": "blog_article",
    "title": "How to review Section 232 metal duties | Attahir Labs"
  },
  "/blog/section-232-pharma-tariffs-2026/": {
    "surface": "blog_article",
    "title": "U.S. pharmaceutical imports and Section 232 | Attahir Labs"
  },
  "/blog/section-232-tariffs-explained/": {
    "surface": "blog_article",
    "title": "How to check Section 232 product coverage | Attahir Labs"
  },
  "/blog/section-301-vs-section-232-vs-section-122/": {
    "surface": "blog_article",
    "title": "Section 301, Section 232 and Section 122 compared | Attahir Labs"
  },
  "/blog/shopify-account-takeover-protection/": {
    "surface": "blog_article",
    "title": "Protect a Shopify store from account takeover | Attahir Labs"
  },
  "/blog/shopify-benchmark-comparisons-removed-may-19/": {
    "surface": "blog_article",
    "title": "Replacing Shopify Benchmark Comparisons | Attahir Labs"
  },
  "/blog/shopify-changelog-best-practices-storechangelog-tie-in/": {
    "surface": "blog_article",
    "title": "Guide moved | Attahir Labs",
    "disabled": true
  },
  "/blog/shopify-changelog-best-practices/": {
    "surface": "blog_article",
    "title": "How to keep a useful Shopify change log | Attahir Labs"
  },
  "/blog/shopify-food-recall-batch-tracking-bulk-salmonella-2026/": {
    "surface": "blog_article",
    "title": "Tracing a bulk ingredient into finished products | Attahir Labs"
  },
  "/blog/shopify-food-recall-batch-tracking-salmonella-seasoning-2026/": {
    "surface": "blog_article",
    "title": "How to trace a seasoning lot through a recipe | Attahir Labs"
  },
  "/blog/shopify-food-recall-batch-tracking-undeclared-allergens-2026/": {
    "surface": "blog_article",
    "title": "How to trace an undeclared allergen by label | Attahir Labs"
  },
  "/blog/shopify-food-recall-batch-tracking-white-cheddar-seasoning-2026/": {
    "surface": "blog_article",
    "title": "Tracing white cheddar seasoning through gift boxes | Attahir Labs"
  },
  "/blog/shopify-hs-codes-and-country-of-origin-setup-checklist-for-duties-at-checkout/": {
    "surface": "blog_article",
    "title": "How to check HS codes and origin in Shopify | Attahir Labs"
  },
  "/blog/shopify-import-duties-cross-border-guide/": {
    "surface": "blog_article",
    "title": "Guide moved | Attahir Labs",
    "disabled": true
  },
  "/blog/shopify-import-duties/": {
    "surface": "blog_article",
    "title": "Shopify import duties and the records behind them | Attahir Labs"
  },
  "/blog/shopify-payments-payout-currency-bank-accounts-2026/": {
    "surface": "blog_article",
    "title": "Shopify Payments payouts in multiple currencies | Attahir Labs"
  },
  "/blog/shopify-product-recall-batch-tracking-undeclared-allergen-2026/": {
    "surface": "blog_article",
    "title": "How to trace an allergen notice to Shopify orders | Attahir Labs"
  },
  "/blog/shopify-recall-batch-tracking-boichik-sesame-allergen-2026/": {
    "surface": "blog_article",
    "title": "A sesame recall and the problem of changing labels | Attahir Labs"
  },
  "/blog/shopify-recall-batch-tracking-halawa-pistachio-salmonella-2026/": {
    "surface": "blog_article",
    "title": "Tracing a pistachio halawa lot across locations | Attahir Labs"
  },
  "/blog/shopify-recall-batch-tracking-moringa-pepperoni-2026/": {
    "surface": "blog_article",
    "title": "Two recall records, two different product searches | Attahir Labs"
  },
  "/blog/shopify-recall-batch-tracking-moringa-salmonella-2026/": {
    "surface": "blog_article",
    "title": "Tracing moringa products by lot and expiry | Attahir Labs"
  },
  "/blog/shopify-warranty-management-what-merchants-need-to-track/": {
    "surface": "blog_article",
    "title": "What to track in a Shopify warranty claim | Attahir Labs"
  },
  "/blog/shopifyql-matches-shopify-reports-2026/": {
    "surface": "blog_article",
    "title": "Using ShopifyQL MATCHES in Shopify reports | Attahir Labs"
  },
  "/blog/sleep-number-bankruptcy-shopify-inventory-lessons-2026/": {
    "surface": "blog_article",
    "title": "Sleep Number and the cash tied up in slow stock | Attahir Labs"
  },
  "/blog/solar-polysilicon-tariffs-2026/": {
    "surface": "blog_article",
    "title": "Solar imports and the 2026 minimum price rules | Attahir Labs"
  },
  "/blog/tariff-engineering-legal-ways-to-reduce-import-duties-2026/": {
    "surface": "blog_article",
    "title": "Tariff engineering and product design decisions | Attahir Labs"
  },
  "/blog/uk-import-duty-post-brexit/": {
    "surface": "blog_article",
    "title": "How to check UK and EU preference claims | Attahir Labs"
  },
  "/blog/us-brazil-section-301-tariff-2026/": {
    "surface": "blog_article",
    "title": "Brazilian imports and the July Section 301 action | Attahir Labs"
  },
  "/blog/us-china-tariff-rates-2026/": {
    "surface": "blog_article",
    "title": "How to check U.S. tariffs on goods from China | Attahir Labs"
  },
  "/blog/us-drone-tariffs-2026/": {
    "surface": "blog_article",
    "title": "Drone imports and the 2026 Section 232 schedules | Attahir Labs"
  },
  "/blog/us-section-338-canada-tariffs-2026/": {
    "surface": "blog_article",
    "title": "Canadian goods and U.S. Section 338 actions | Attahir Labs"
  },
  "/blog/usmca-not-renewed-2026-shopify-tariff-risk/": {
    "surface": "blog_article",
    "title": "What the 2026 USMCA review meant for importers | Attahir Labs"
  },
  "/blog/warranty-policy-reduce-refunds/": {
    "surface": "blog_article",
    "title": "How to write a clear warranty policy | Attahir Labs"
  },
  "/blog/wcag-accessibility-guide/": {
    "surface": "blog_article",
    "title": "WCAG testing for an online store | Attahir Labs"
  },
  "/contact.html": {
    "surface": "contact",
    "title": "Contact Attahir Labs | Web Design &amp; Shopify App Support"
  },
  "/duty/": {
    "surface": "duty_calculator",
    "title": "US Import Duty Calculator &amp; Quartz Checklist | Attahir Labs"
  },
  "/duty/rates/": {
    "surface": "duty_rates",
    "title": "Historical Tariff Assumptions, March 2026 | Attahir Labs"
  },
  "/": {
    "surface": "homepage",
    "title": "Shopify Apps &amp; Storefront Design | Attahir Labs"
  },
  "/privacy.html": {
    "surface": "legal",
    "title": "Privacy Policy | Attahir Labs"
  },
  "/shipping/": {
    "surface": "shipping_calculator",
    "title": "Shipping Cost Calculator for Parcels | Attahir Labs"
  },
  "/terms.html": {
    "surface": "legal",
    "title": "Terms of Service | Attahir Labs"
  },
  "/tools/access-checker/": {
    "surface": "access_checker",
    "title": "Free WCAG Accessibility Checker | Attahir Labs",
    "disabled": true
  },
  "/tools/": {
    "surface": "tools_hub",
    "title": "Free Store Calculators and Website Checks | Attahir Labs"
  },
  "/web-design/": {
    "surface": "services",
    "title": "Web Design &amp; Shopify Store Setup | Attahir Labs"
  },
  "/web-design/start/": {
    "surface": "services",
    "title": "Start a Website Project | Attahir Labs"
  }
});
  // END GENERATED PAGES
  // BEGIN GENERATED LISTINGS (tools/sync-measurement.mjs)
  const listingApps = Object.freeze({
  "stockclearance": "stockclearance",
  "tariffshield": "tariffshield",
  "shelflife": "shelflife",
  "storechangelog": "storechronicle"
});
  // END GENERATED LISTINGS
  const publicApps = new Set(Object.values(listingApps));
  const campaignValues = Object.freeze({
    utm_source: ['attahirlabs', 'newsletter', 'shopify', 'google', 'bing', 'chatgpt', 'claude', 'gemini', 'linkedin', 'reddit'],
    utm_medium: ['website', 'email', 'organic', 'referral', 'social', 'cpc', 'ai-assistant'],
    utm_campaign: ['tariffshield', 'stockclearance', 'shelflife', 'storechronicle', 'free-tools', 'blog', 'portfolio', 'launch'],
    utm_content: ['homepage_public_apps', 'apps_hub_hero', 'app_page_hero', 'app_page_cta', 'app_page_footer', 'dead_stock_guide_cta', 'dead_stock_guide_faq', 'blog_cta', 'tool_cta', 'nav', 'footer']
  });
  const campaignKeys = { utm_source: 'campaign_source', utm_medium: 'campaign_medium', utm_campaign: 'campaign_name', utm_content: 'campaign_content' };
  const referrerHosts = new Set(['attahirlabs.com', 'www.attahirlabs.com', 'apps.shopify.com', 'google.com', 'www.google.com', 'google.ca', 'www.google.ca', 'bing.com', 'www.bing.com', 'duckduckgo.com', 'search.yahoo.com', 'chatgpt.com', 'claude.ai', 'gemini.google.com', 'perplexity.ai', 'www.perplexity.ai', 'www.linkedin.com', 'www.reddit.com', 't.co']);
  let pageContext = null;
  let booted = false;

  function optedOut() {
    if (root.ATTAHIR_ANALYTICS_DISABLED === true || root['ga-disable-' + MEASUREMENT_ID] === true || root.ATTAHIR_ANALYTICS_CONSENT === 'denied') return true;
    try { return root.localStorage?.getItem(OPT_OUT_STORAGE_KEY) === 'true'; }
    catch (_) { return true; }
  }

  function safeCampaign(search) {
    const clean = {};
    const query = new URLSearchParams(String(search || ''));
    // This old first-party tool handoff is referral context, not a new acquisition campaign.
    if (query.get('utm_source') === 'attahirlabs' && query.get('utm_medium') === 'tool'
      && query.get('utm_campaign') === 'accessshield' && query.get('utm_content') === 'access_checker_result_cta') return clean;
    for (const [key, values] of Object.entries(campaignValues)) {
      const input = query.getAll(key);
      if (input.length === 1 && values.includes(input[0])) clean[campaignKeys[key]] = input[0];
    }
    return clean;
  }

  function safeReferrer(input) {
    try {
      const url = new URL(input);
      if (url.protocol !== 'https:' || url.username || url.password || url.port || !referrerHosts.has(url.hostname)) return '';
      return url.origin + '/';
    } catch (_) { return ''; }
  }

  function accessCheckerHandoff(search) {
    const query = new URLSearchParams(String(search || ''));
    const exact = (key, value) => query.getAll(key).length === 1 && query.get(key) === value;
    return (exact('from', 'access_checker') && exact('placement', 'result_cta'))
      || (exact('utm_source', 'attahirlabs') && exact('utm_medium', 'tool')
        && exact('utm_campaign', 'accessshield') && exact('utm_content', 'access_checker_result_cta'));
  }

  function canonicalPath(pathname) {
    let path = String(pathname || '').replace(/\/index\.html$/, '/');
    // Cloudflare Pages also serves root .html documents without their extension.
    const documentAlias = path.replace(/\/$/, '') + '.html';
    if (Object.prototype.hasOwnProperty.call(pages, documentAlias)) return documentAlias;
    if (!path.endsWith('/') && !path.endsWith('.html')) path += '/';
    return Object.prototype.hasOwnProperty.call(pages, path) ? path : null;
  }

  function bootstrap(doc, location) {
    if (booted || !doc || !location) return;
    booted = true;
    const path = canonicalPath(location.pathname);
    // Known public pages only; redirects/review artifacts and local QA never send.
    if (!path || pages[path].disabled || location.protocol !== 'https:' || !['attahirlabs.com', 'www.attahirlabs.com'].includes(location.hostname) || location.port || optedOut()) return;
    // Owned browser QA can opt into a finite diagnostic class before bootstrap.
    // No URL parameter, storage value or marker can establish merchant identity.
    const diagnostic = ['internal', 'development', 'review', 'monitoring'].includes(root.ATTAHIR_ANALYTICS_TRAFFIC_CLASS)
      ? root.ATTAHIR_ANALYTICS_TRAFFIC_CLASS : null;
    pageContext = {
      page_location: 'https://attahirlabs.com' + path,
      page_path: path,
      page_title: pages[path].title,
      page_referrer: safeReferrer(doc.referrer),
      surface: pages[path].surface,
      traffic_class: diagnostic || 'unclassified',
      environment: 'production',
      classification_source: diagnostic ? 'browser_diagnostic_marker' : 'unclassified',
      measurement_version: VERSION,
      ...safeCampaign(location.search)
    };
    root.dataLayer = root.dataLayer || [];
    root.gtag = root.gtag || function () { root.dataLayer.push(arguments); };
    root.gtag('js', new Date());
    // Safe defaults also cover SDK session/engagement events. The one owned
    // page_view below replaces gtag's default page_view.
    root.gtag('set', { ...pageContext, allow_google_signals: false, allow_ad_personalization_signals: false });
    root.gtag('config', MEASUREMENT_ID, { ...pageContext, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
    root.gtag('event', 'page_view', { ...pageContext });
    const script = doc.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID;
    doc.head.appendChild(script);
  }

  const contract = Object.freeze({
    app_store_outbound: { required: ['surface', 'placement', 'app_name', 'destination_type'], optional: [] },
    surface_viewed: { required: ['surface', 'surface_group'], optional: [] },
    cta_clicked: { required: ['surface', 'placement', 'destination_type'], optional: [] },
    tool_started: { required: ['surface', 'tool_name'], optional: [] },
    tool_completed: { required: ['surface', 'tool_name', 'result_band'], optional: [] },
    tool_failed: { required: ['surface', 'tool_name', 'error_code'], optional: [] },
    tool_validation_failed: { required: ['surface', 'tool_name', 'error_code'], optional: [] },
    contact_intent: { required: ['surface', 'placement'], optional: ['app_name'] },
    tool_to_app_referral: {
      required: ['surface', 'placement', 'tool_name', 'app_name'],
      optional: []
    },
    tool_referral_landed: {
      required: ['surface', 'placement', 'tool_name', 'app_name'],
      optional: []
    }
  });

  const enums = Object.freeze({
    surface: new Set(['services', 'homepage', 'apps_hub', 'app_page', 'blog_hub', 'blog_article', 'tools_hub', 'duty_rates', 'contact', 'legal', 'review', 'duty_calculator', 'shipping_calculator', 'access_checker']),
    surface_group: new Set(['tool']),
    placement: new Set(['nav', 'hero', 'app_card', 'content', 'article_inline', 'article_footer', 'footer', 'result_cta', 'tool_result']),
    destination_type: new Set([
      'apps_hub',
      'app_page',
      'shopify_app_store',
      'contact',
      'tool',
      'blog'
    ]),
    app_name: new Set([
      'tariffshield',
      'stockclearance',
      'shelflife',
      'accessshield',
      'storechronicle',
      'warrantytracker'
    ]),
    tool_name: new Set(['duty_calculator', 'shipping_calculator', 'access_checker']),
    result_band: new Set([
      'low',
      'medium',
      'high',
      'very_high',
      'not_available',
      'excellent_80_100',
      'needs_work_50_79',
      'poor_0_49'
    ]),
    error_code: new Set([
      'validation',
      'rate_limited',
      'network',
      'upstream',
      'timeout',
      'unknown'
    ])
  });

  const prohibitedKeyParts = new Set([
    'url',
    'domain',
    'shop',
    'email',
    'ip',
    'user',
    'agent',
    'query',
    'search',
    'text',
    'product',
    'order',
    'customer',
    'hs',
    'code',
    'referrer',
    'exception',
    'stack',
    'secret',
    'token',
    'input',
    'value',
    'issue',
    'finding',
    'description'
  ]);

  function normalizedKeyParts(key) {
    return String(key)
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  }

  function containsProhibitedKey(params, allowedKeys) {
    return Object.keys(params).some((key) => {
      if (allowedKeys.has(key)) return false;
      return normalizedKeyParts(key).some((part) => prohibitedKeyParts.has(part));
    });
  }

  function gtagTransport(name, params) {
    if (!pageContext || optedOut()) return;
    if (typeof root.gtag === 'function') root.gtag('event', name, { ...pageContext, ...params });
  }

  function createAnalytics(options) {
    let transport = options && Object.prototype.hasOwnProperty.call(options, 'transport')
      ? options.transport
      : gtagTransport;
    const seen = new Set();

    function validate(name, params) {
      const rule = contract[name];
      if (!rule || !params || typeof params !== 'object' || Array.isArray(params)) return null;
      if (name === 'app_store_outbound' && (!publicApps.has(params.app_name) || params.destination_type !== 'shopify_app_store')) return null;
      const allowedKeys = new Set([...rule.required, ...rule.optional]);
      if (containsProhibitedKey(params, allowedKeys)) return null;

      const clean = {};
      for (const key of rule.required) {
        const value = params[key];
        if (typeof value !== 'string' || !value || !enums[key]?.has(value)) return null;
        clean[key] = value;
      }
      for (const key of rule.optional) {
        if (params[key] === undefined || params[key] === null || params[key] === '') continue;
        if (typeof params[key] !== 'string' || !enums[key]?.has(params[key])) return null;
        clean[key] = params[key];
      }
      return { name, params: clean };
    }

    function emit(name, params) {
      const event = validate(name, params);
      if (!event) return null;
      try {
        if (typeof transport === 'function') transport(event.name, event.params);
      } catch (_) {
        // Analytics must never affect navigation or tool behavior.
      }
      return event;
    }

    function once(actionKey, name, params) {
      if (typeof actionKey !== 'string' || !actionKey || seen.has(actionKey)) return null;
      const event = emit(name, params);
      if (event) seen.add(actionKey);
      return event;
    }

    return {
      emit,
      once,
      validate,
      setTransport(next) {
        transport = next;
      }
    };
  }

  function dutyResultBand(ratePercent) {
    const rate = Number.parseFloat(String(ratePercent));
    if (!Number.isFinite(rate)) return 'not_available';
    if (rate <= 5) return 'low';
    if (rate <= 15) return 'medium';
    if (rate <= 30) return 'high';
    return 'very_high';
  }

  function shippingResultBand(lowestEstimate) {
    const amount = Number(lowestEstimate);
    if (!Number.isFinite(amount)) return 'not_available';
    if (amount <= 20) return 'low';
    if (amount <= 50) return 'medium';
    return 'high';
  }

  function surfaceFromPath(pathname) {
    const path = String(pathname || '').split(/[?#]/, 1)[0].replace(/\/index\.html$/, '/').replace(/\/$/, '') || '/';
    if (path === '/duty') return 'duty_calculator';
    if (path === '/shipping') return 'shipping_calculator';
    if (path === '/tools/access-checker') return 'access_checker';
    return null;
  }

  function datasetKey(key) {
    return 'analytics' + key
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('');
  }

  const analytics = createAnalytics({});

  const boundDocuments = new WeakSet();
  function appFromLink(href) {
    try {
      const url = new URL(href, 'https://attahirlabs.com');
      if (url.protocol !== 'https:' || url.hostname !== 'apps.shopify.com' || url.port || url.username || url.password) return null;
      const handle = url.pathname.replace(/^\//, '').replace(/\/$/, '');
      return Object.prototype.hasOwnProperty.call(listingApps, handle) ? listingApps[handle] : null;
    } catch (_) { return null; }
  }

  function placementFor(anchor, surface) {
    const explicit = anchor.dataset?.analyticsPlacement;
    if (enums.placement.has(explicit)) return explicit;
    if (anchor.closest('nav, header')) return 'nav';
    if (anchor.closest('footer')) return 'footer';
    if (anchor.closest('.blog-app-cta, [data-app-cta]')) return 'article_footer';
    if (anchor.closest('.hero, .page-hero, .product-hero')) return 'hero';
    if (anchor.closest('.app-card, .product-card, .app-info')) return 'app_card';
    return surface === 'blog_article' ? 'article_inline' : 'content';
  }

  function bindDom(doc, location) {
    if (!doc || !location || boundDocuments.has(doc)) return;
    boundDocuments.add(doc);
    const surface = surfaceFromPath(location.pathname);
    if (surface && !pages[canonicalPath(location.pathname)]?.disabled) {
      analytics.once(
        `surface:${surface}`,
        'surface_viewed',
        { surface, surface_group: 'tool' }
      );
    }

    doc.addEventListener('click', function (event) {
      if (event.defaultPrevented) return;
      const anchor = event.target?.closest?.('a[href]');
      const app = anchor && appFromLink(anchor.getAttribute('href'));
      if (app && pageContext) {
        analytics.emit('app_store_outbound', {
          surface: pageContext.surface, placement: placementFor(anchor, pageContext.surface),
          app_name: app, destination_type: 'shopify_app_store'
        });
        return; // One canonical event even when a legacy data attribute is present.
      }
      if (anchor && pageContext) {
        const href = anchor.getAttribute('href');
        let contact = false;
        try {
          const url = new URL(href, 'https://attahirlabs.com');
          contact = (url.protocol === 'mailto:' && url.pathname.toLowerCase() === 'support@attahirlabs.com')
            || (url.origin === 'https://attahirlabs.com' && ['/contact', '/contact.html'].includes(url.pathname));
        } catch (_) { /* An unrecognized link is not a contact intent. */ }
        if (contact) {
          const product = pageContext.page_path.match(/^\/apps\/([^/]+)\/$/)?.[1];
          analytics.emit('contact_intent', {
            surface: pageContext.surface, placement: placementFor(anchor, pageContext.surface),
            ...(enums.app_name.has(product) ? { app_name: product } : {})
          });
          return; // Do not double-send annotated contact links; never send the mailto query.
        }
      }
      const element = event.target?.closest?.('[data-analytics-event]');
      if (!element) return;
      const name = element.dataset.analyticsEvent;
      if (name === 'app_store_outbound') return; // Only verified listing anchors above.
      const rule = contract[name];
      if (!rule) return;
      const params = {};
      for (const key of [...rule.required, ...rule.optional]) {
        const value = element.dataset[datasetKey(key)];
        if (value !== undefined) params[key] = value;
      }
      analytics.emit(name, params);
    });
  }

  // Supported runtime opt-out also stops the already loaded Google SDK. Direct
  // configuration flags are intended for preinitialization.
  analytics.disable = function (options) {
    root.ATTAHIR_ANALYTICS_DISABLED = true;
    root['ga-disable-' + MEASUREMENT_ID] = true;
    if (options?.persist) {
      try { root.localStorage?.setItem(OPT_OUT_STORAGE_KEY, 'true'); } catch (_) { /* Profile may deny storage. */ }
    }
  };
  analytics.createAnalytics = createAnalytics;
  analytics.dutyResultBand = dutyResultBand;
  analytics.shippingResultBand = shippingResultBand;
  analytics.surfaceFromPath = surfaceFromPath;
  analytics.bindDom = bindDom;
  analytics.safeCampaign = safeCampaign;
  analytics.safeReferrer = safeReferrer;
  analytics.canonicalPath = canonicalPath;
  analytics.appFromLink = appFromLink;
  analytics.VERSION = VERSION;
  analytics.EVENTS = Object.freeze(Object.keys(contract));

  if (root.document && root.location) {
    // An off choice in another same-origin tab must stop this SDK too. Turning
    // on never reactivates an existing document, including a BFCache restore.
    root.addEventListener?.('storage', function (event) {
      if (event.key !== OPT_OUT_STORAGE_KEY || event.newValue !== 'true') return;
      try {
        if (event.storageArea !== root.localStorage) return;
      } catch (_) { /* A relevant off event stays fail-closed if access is denied. */ }
      analytics.disable();
    });
    root.addEventListener?.('pageshow', function (event) {
      if (event.persisted && optedOut()) analytics.disable();
    });
    bootstrap(root.document, root.location);
    if (pageContext?.page_path === '/apps/accessshield/' && accessCheckerHandoff(root.location.search)) {
      analytics.once('accesschecker:landing', 'tool_referral_landed', {
        surface: 'app_page', placement: 'result_cta', tool_name: 'access_checker', app_name: 'accessshield'
      });
    }
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', () => bindDom(root.document, root.location));
    } else {
      bindDom(root.document, root.location);
    }
  }

  return analytics;
});
