import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { productExample } from './product-examples.mjs';
import { productHeading, walkthrough, escapeHTML as esc } from './design-components.mjs';
import { applyCinematic } from './cinematic-components.mjs';
import { publicPages } from './build-static.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const products = [
  {
    slug: 'accessshield',
    name: 'AccessShield',
    headline: 'Make your storefront easier to use.',
    description:
      'Use the free checker to find storefront issues to investigate. See how a theme editor can follow one finding from the report to a keyboard and screen-reader recheck.',
    kicker: 'Accessibility for Shopify',
    title: 'Accessibility review',
    rows: [
      ['Page', 'Contact'],
      ['Field', 'Email address'],
      ['Finding', 'Missing label'],
    ],
    features: [
      [
        'Start with a page',
        'Run the free checker on the storefront page you want to review. Interactive states such as an open drawer may need a separate manual check.',
      ],
      [
        'Locate the control',
        'Match each finding to the field, button or link a shopper encounters. Use the surrounding heading or form to find it in the theme.',
      ],
      [
        'Check the shopper’s task',
        'Follow the same path with a keyboard and a screen reader after the fix. An automated check alone cannot establish that the whole storefront is accessible.',
      ],
    ],
    walkthroughTitle: 'Fix a missing label in a contact form',
    walkthroughDescription:
      'In this fictional storefront, the Contact page has an email field above the Send button. The words “Email address” appear beside it, but a screen reader has no field name to announce.',
    demo: [
      ['Locate the email field', 'Find it in the Contact page’s message form.'],
      ['Connect a visible label', 'Update the label and input together in the theme.'],
      ['Recheck the same field', 'Repeat the scan and the shopper’s keyboard path.'],
    ],
    exampleSteps: [
      {
        title: 'Contact page · Email field',
        text: 'The words “Email address” are in an ordinary span. They tell a sighted shopper what to type, but they are not connected to this input.',
        code: '<span>Email address</span>\n<input type="email" id="contact-email">',
      },
      {
        title: 'Theme edit · Contact form',
        text: 'Replace the span with a visible label. Give its for attribute the same value as the input’s unique id. The label names the field when a shopper focuses it.',
        code: '<label for="contact-email">Email address</label>\n<input type="email" id="contact-email">',
      },
      {
        title: 'Verification · Contact page',
        text: 'Run the checker on the same Contact URL and confirm the missing-label finding for this field has cleared. Tab into the field with a screen reader on. Its announced name should be “Email address”.',
      },
    ],
    notifyLabel: 'Get notified when AccessShield launches',
  },
  {
    slug: 'warrantytracker',
    name: 'WarrantyTracker',
    headline: 'Care that continues after checkout.',
    description:
      'See how a support team could check a purchase, look up the warranty terms and give a customer a clear update on an open claim.',
    kicker: 'Warranty operations for Shopify',
    title: 'Warranty workspace',
    rows: [
      ['Product', 'Table lamp'],
      ['Order', '1042'],
      ['Claim status', 'Awaiting photo'],
    ],
    features: [
      ['Identify the purchase', 'Keep the order reference and product together when registering an item.'],
      [
        'Check the terms',
        'Review the coverage dates and covered issue before setting an expectation with the customer.',
      ],
      [
        'Follow the open claim',
        'Give support a status and a next step to communicate while the claim is under review.',
      ],
    ],
    walkthroughTitle: 'Follow a table lamp from purchase to claim',
    walkthroughDescription:
      'This fictional shop covers switch defects for 12 months. A customer reports a faulty switch on November 3, 2026. These example terms belong to the shop.',
    demo: [
      ['Register the purchase', 'Which order and item does the warranty cover?'],
      ['Look up the coverage', 'Does the reported fault fall within the example terms?'],
      ['Explain the claim status', 'What can support tell the customer today?'],
    ],
    exampleSteps: [
      {
        title: 'Registration · Order 1042',
        text: 'One table lamp, purchased January 12, 2026. The registration ties that lamp to order 1042.',
        reply: 'I found the table lamp registered to your January 12 order.',
      },
      {
        title: 'Coverage · Switch defects',
        text: 'The example warranty runs January 12, 2026 through January 11, 2027. The November 3 switch report is within that period. The claim still needs review.',
        reply: 'Your lamp is within its coverage period. We can review the reported switch fault.',
      },
      {
        title: 'Claim · Awaiting photo',
        text: 'Support has opened a claim against the registered lamp and requested a photo of the switch. A replacement decision is pending.',
        reply: 'Your claim is open. Please send the switch photo so we can review it.',
      },
    ],
    notifyLabel: 'Notify me at launch',
  },
].map((p) => ({ ...p, icon: `/assets/icons/${p.slug}-suite.svg` }));
function write(file, s) {
  s = applyCinematic(s, path.relative(root, file));
  if (fs.readFileSync(file, 'utf8') === s) return;
  if (check) {
    console.error(`${path.relative(root, file)} needs vector sync`);
    process.exitCode = 1;
  } else fs.writeFileSync(file, s);
}
for (const p of products) {
  const file = path.join(root, `apps/${p.slug}/index.html`);
  let html = fs.readFileSync(file, 'utf8');
  const signup = html.match(/<form class="release-signup"[\s\S]*?<\/form>/)?.[0];
  if (!signup) throw new Error(`Missing real signup form for ${p.slug}`);
  const form = signup.replace(
    /<h2 id="signup-heading">[\s\S]*?<input type="hidden"/,
    '<h3 id="signup-heading">Get notified about ' + p.name + '</h3>\n<input type="hidden"',
  );
  const checker = p.slug === 'accessshield';
  const main = `<main class="product-page" id="main">
   <section class="product-hero al-dark"><div class="container">
     <div class="hero-copy">${productHeading(p)}
       <h1 class="al-title">${p.headline}</h1>
       <p class="al-lead">${p.description}</p>
       <div class="button-row" id="setup"><a class="al-action" href="#notify">Get notified at launch</a><a class="al-link" href="${checker ? '/tools/access-checker/' : '#walkthrough'}">${checker ? 'Try the free checker' : 'Follow a claim'}</a></div>
       <p class="plan-summary">App Store listing in preparation</p>
     </div>
     ${productExample(p)}
   </div></section>
   <section id="features"><div class="container">
     <div class="section-head"><div class="al-kicker">${p.kicker}</div><h2>${checker ? 'Review a storefront finding.' : 'What support needs to know.'}</h2></div>
     <div class="feature-grid">${p.features.map(([h, t], i) => `<article data-reveal><span aria-hidden="true">0${i + 1}</span><h3>${esc(h)}</h3><p>${esc(t)}</p></article>`).join('')}</div>
   </div></section>
   ${walkthrough(p)}
   <section id="notify" class="two-col signup-section"><div class="container">
     <div class="section-head"><div class="al-kicker">In development</div>
       <h2>One email at launch.</h2><p class="section-copy">We’ll let you know when ${p.name} is available on the Shopify App Store.</p>
     </div>${form}
   </div></section>
   <section id="faq" class="two-col"><div class="container"><div class="section-head">
    <div class="al-kicker">Questions</div><h2>Before the launch.</h2></div>
    <div class="faq-list">
     <details><summary>Can I install ${p.name} today?</summary><p>The public listing is still in preparation. ${checker ? 'You can already <a href="/tools/access-checker/">run a free storefront check</a>.' : 'Follow the example above to see how a claim could work.'}</p></details>
     <details><summary>What will you email me?</summary><p>You’ll get a launch notification for ${p.name}. You can cancel by emailing <a href="mailto:support@attahirlabs.com">support@attahirlabs.com</a>.</p></details>
     <details><summary>Are the features and plans final?</summary><p>These examples show the product direction. Check the released listing for available features, prices and terms before installing.</p></details>
     <details><summary>How can I reach the team?</summary><p>Visit <a href="/contact">Contact</a> for support and product questions.</p></details>
    </div>
   </div></section>
 </main>`;
  const title =
    p.name +
    (checker
      ? ' | Shopify accessibility checks in development'
      : ' | Shopify warranty tracking in development');
  const desc = checker
    ? 'See how to identify a missing form label and test a fix. Try the free accessibility checker or get an email when AccessShield launches.'
    : 'Follow a sample warranty claim from purchase to status update. Request a launch email for WarrantyTracker, in development for Shopify.';
  html = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta (?:name="description"|property="og:description") content="[^"]*">/g, (tag) =>
      tag.replace(/content="[^"]*"/, `content="${desc}"`),
    )
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`);
  html = html
    .replace(/<main\b[\s\S]*?<\/main>/, main)
    .replace(/<body[^>]*>/, `<body data-product="${p.slug}" data-page="product">`);
  write(file, html);
}
// Apply one consistent shell to every published document, including video and form pages.
for (const file of publicPages(root)) write(file, fs.readFileSync(file, 'utf8'));
