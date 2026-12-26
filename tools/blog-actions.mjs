// Keep one relevant next step per guide. Listing URLs come from the verified app catalog.
import fs from 'node:fs';
import { escapeHTML as esc } from './design-components.mjs';
const { products } = JSON.parse(fs.readFileSync(new URL('../data/public-apps.json', import.meta.url)));
const { articles, publicApps, resourceCtas, articleHrefOverrides } = JSON.parse(
  fs.readFileSync(new URL('../data/blog-cta-contract.json', import.meta.url)),
);
const copy = {
  stockclearance: [
    'StockClearance for Shopify',
    'Which size should go on sale?',
    'Scan inventory and find slow sellers with the free plan. Preview a markdown for just one size and check the minimum price before approving a campaign. Check campaign access in the app.',
    'Install StockClearance',
  ],
  shelflife: [
    'ShelfLife for Shopify',
    'Which lot should ship first?',
    'Keep the lot code, supplier and expiry date together. Use picking guidance and set expiry alerts for the stock you need to check. Follow official instructions for safety and recall decisions.',
    'Install ShelfLife',
  ],
  tariffshield: [
    'TariffShield for Shopify',
    'Review the margin on a quartz shipment',
    'Compare scenarios for supported U.S. quartz surface imports. An estimate needs complete reviewed filing facts and current rate evidence. Missing or unsupported inputs leave it blank.',
    'Install TariffShield',
  ],
  storechronicle: [
    'StoreChronicle for Shopify',
    'Follow a change back to the record',
    'Compare retained values, set rules for review and preview eligible restorations. Coverage depends on access and what the store recorded after setup.',
    'Install StoreChronicle',
  ],
  'access-checker': [
    'Free storefront check',
    'Test a page on your store',
    'Start with a product or cart page. Check automated findings with a keyboard and screen reader. A scan alone can’t certify compliance.',
    'Open the accessibility checker',
  ],
  'warrantytracker-preview': [
    'WarrantyTracker · In preparation',
    'Want to hear when it’s ready?',
    'Get one email when the app is available. You can also try a sample claim on the product page.',
    'Get a launch notification',
  ],
  'official-sources': [
    'Verify your entry',
    'Check the rules for this market',
    'Use the original notices and confirm the treatment for your product, origin and entry date with a customs professional.',
    'Go to official sources',
  ],
  sources: [
    'Source notes',
    'Check the original documents',
    'Start with the dated notices, then check for amendments or replacement instructions before acting on a new shipment.',
    'Review the sources',
  ],
  'landed-cost': [
    'Worked example',
    'What does each unit cost?',
    'Put the invoice, freight and fees on one sheet. See how to handle a missing duty figure and account for units you can’t sell.',
    'See the landed cost example',
  ],
  shipping: [
    'Free tool',
    'Try a different box size',
    'Compare a parcel’s scale weight with its dimensional weight and see the effect on your shipping budget.',
    'Estimate shipping',
  ],
  'broker-checklist': [
    'Hiring a broker',
    'Send the same shipment to each candidate',
    'Compare what each quote includes and who takes responsibility for follow-up.',
    'Use the broker checklist',
  ],
  'shopify-duties': [
    'Store setup',
    'Check the product behind a duty quote',
    'Follow one variant from the supplier’s description to the HS code and origin in Shopify.',
    'Review your product records',
  ],
  'origin-checks': [
    'Next step',
    'Gather proof of origin',
    'Check what evidence your broker needs for a CUSMA or USMCA preference claim.',
    'Review origin records',
  ],
  'change-history': [
    'Store operations',
    'Leave a record for the next review',
    'Log who approved a setting change, the effective date and what your team checked afterward. Keep banking details out of shared notes.',
    'Use the change log guide',
  ],
  security: [
    'Shopify Help Center',
    'Review your account security',
    'Check Shopify’s instructions for securing your account, protecting access and recognizing suspicious messages.',
    'Read Shopify’s security guidance',
  ],
  'metric-targets': [
    'Shopify Help Center',
    'Set a target in Analytics',
    'Use Shopify’s instructions to choose the metric, date range and target you want to follow.',
    'See how to set a target',
  ],
};

export function action(slug) {
  const key = articles[slug];
  const product = products.find((p) => p.slug === key);
  const [kicker, title, text, label] = copy[key] || [];
  if (!label) throw new Error('No reviewed guide action for ' + slug);
  if (product && publicApps[key] !== product.listing) throw new Error('Wrong listing for ' + slug);
  const type = product ? 'app' : 'resource';
  const url = product
    ? product.listing +
      '?utm_source=attahirlabs&utm_medium=website&utm_campaign=' +
      key +
      '&utm_content=blog_cta'
    : resourceCtas[key];
  const href = articleHrefOverrides[slug] || esc(url);
  if (!url) throw new Error('Missing destination for ' + slug);
  const availability = key === 'warrantytracker-preview' ? ' data-app-availability="in-preparation"' : '';
  const marker = product ? 'data-app-store-cta' : 'data-resource-link';
  const outbound = url.startsWith('https:') ? ' rel="noopener" target="_blank"' : '';
  const icon = product
    ? `<img src="${esc(product.icon)}" srcset="/assets/icons/${key}-144.webp 1x" width="44" height="44" alt="" loading="lazy">`
    : '';
  return `<aside class="blog-${type}-cta" data-${type}-cta="${key}"${availability} aria-labelledby="next-action">
<p class="blog-cta-eyebrow">${icon}${esc(kicker)}</p>
<h2 id="next-action">${esc(title)}</h2>
<p>${esc(text)}</p>
<a ${marker} href="${href}"${outbound}>${esc(label)}<span aria-hidden="true"></span></a>
</aside>`;
}
