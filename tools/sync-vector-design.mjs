import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {productNav,productFooter,scene,walkthrough,escapeHTML as esc} from './design-components.mjs';
import {storefrontShowcase} from './studio-components.mjs';
import {applyCinematic} from './cinematic-components.mjs';
import {publicPages} from './build-static.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const check=process.argv.includes('--check');
const products = [
  {
    slug: 'accessshield', name: 'AccessShield', headline: 'Make your storefront easier to use.',
    description: 'Use the free checker to find storefront issues to investigate. See how a theme editor can follow one finding from the report to a keyboard and screen-reader recheck.',
    kicker: 'Accessibility for Shopify', title: 'Accessibility review',
    rows: [['Page', 'Contact'], ['Field', 'Email address'], ['Finding', 'Missing label']],
    features: [
      ['Start with a page', 'Run the free checker on the storefront page you want to review. Interactive states such as an open drawer may need a separate manual check.'],
      ['Locate the control', 'Match each finding to the field, button or link a shopper encounters. Use the surrounding heading or form to find it in the theme.'],
      ['Check the shopper’s task', 'Follow the same path with a keyboard and a screen reader after the fix. An automated check alone cannot establish that the whole storefront is accessible.']
    ],
    walkthroughTitle: 'Fix a missing label in a contact form',
    walkthroughDescription: 'In this fictional storefront, the Contact page has an email field above the Send button. The words “Email address” appear beside it, but a screen reader has no field name to announce.',
    demo: [
      ['Locate the email field', 'Find it in the Contact page’s message form.'],
      ['Connect a visible label', 'Update the label and input together in the theme.'],
      ['Recheck the same field', 'Repeat the scan and the shopper’s keyboard path.']
    ],
    exampleSteps: [
      {title: 'Contact page · Email field', text: 'The words “Email address” are in an ordinary span. They tell a sighted shopper what to type, but they are not connected to this input.', code: '<span>Email address</span>\n<input type="email" id="contact-email">'},
      {title: 'Theme edit · Contact form', text: 'Replace the span with a visible label. Give its for attribute the same value as the input’s unique id. The label names the field when a shopper focuses it.', code: '<label for="contact-email">Email address</label>\n<input type="email" id="contact-email">'},
      {title: 'Verification · Contact page', text: 'Run the checker on the same Contact URL and confirm the missing-label finding for this field has cleared. Tab into the field with a screen reader on. Its announced name should be “Email address”.'}
    ],
    notifyLabel: 'Get notified when AccessShield launches'
  },
  {
    slug: 'warrantytracker', name: 'WarrantyTracker', headline: 'Care that continues after checkout.',
    description: 'Keep the purchase, warranty terms and open claim together so support can answer a customer’s next question.',
    kicker: 'Warranty operations for Shopify', title: 'Warranty workspace',
    rows: [['Product', 'Table lamp'], ['Order', '1042'], ['Claim status', 'Awaiting photo']],
    features: [
      ['Identify the purchase', 'Keep the order reference and product together when registering an item.'],
      ['Check the terms', 'Review the coverage dates and covered issue before setting an expectation with the customer.'],
      ['Follow the open claim', 'Give support a status and a next step to communicate while the claim is under review.']
    ],
    walkthroughTitle: 'Follow a table lamp from purchase to claim',
    walkthroughDescription: 'This fictional shop covers switch defects for 12 months. A customer reports a faulty switch on November 3, 2026. These example terms belong to the shop.',
    demo: [
      ['Register the purchase', 'Which order and item does the warranty cover?'],
      ['Look up the coverage', 'Does the reported fault fall within the example terms?'],
      ['Explain the claim status', 'What can support tell the customer today?']
    ],
    exampleSteps: [
      {title: 'Registration · Order 1042', text: 'One table lamp, purchased January 12, 2026. The registration ties that lamp to order 1042.', reply: 'I found the table lamp registered to your January 12 order.'},
      {title: 'Coverage · Switch defects', text: 'The example warranty runs January 12, 2026 through January 11, 2027. The November 3 switch report is within that period. The claim still needs review.', reply: 'Your lamp is within its coverage period. We can review the reported switch fault.'},
      {title: 'Claim · Awaiting photo', text: 'Support has opened a claim against the registered lamp and requested a photo of the switch. A replacement decision is pending.', reply: 'Your claim is open. Please send the switch photo so we can review it.'}
    ],
    notifyLabel: 'Notify me at launch'
  }
].map(p => ({...p, icon: `/assets/icons/${p.slug}-suite.svg`}));
function write(file,s){s=applyCinematic(s,path.relative(root,file));if(fs.readFileSync(file,'utf8')===s)return;if(check){console.error(`${path.relative(root,file)} needs vector sync`);process.exitCode=1;}else fs.writeFileSync(file,s);}
for(const p of products){
 const file=path.join(root,`apps/${p.slug}/index.html`);let html=fs.readFileSync(file,'utf8');
 const form=html.match(/<form class="release-signup"[\s\S]*?<\/form>/)?.[0];
 if(!form)throw new Error(`Missing real signup form for ${p.slug}`);
 const concept=`<figure class="product-shot"><div class="concept-dashboard"><div class="dash-top"><img src="${p.icon}" alt="" width="25" height="25"><span>${p.name}</span><span>Interface concept</span></div><h3>${p.title}</h3>${p.rows.map(([a,b])=>`<div class="dash-row"><span>${a}</span><span>${b}</span></div>`).join('')}</div><figcaption>Illustrative preview · App in development</figcaption></figure>`;
 let main=`<main class="product-page" id="main"><section class="page-hero product-hero"><div class="container hero-copy"><div class="eyebrow">${p.kicker}</div><div class="product-heading"><img class="product-icon" src="${p.icon}" alt="${p.name} logo" width="28" height="28"><span>${p.name}</span></div><h1>${p.headline}</h1><p class="lede">${p.description}</p><div class="button-row"><a class="btn btn-primary" href="#notify">Get notified at launch ↗</a><a class="btn btn-secondary" href="${p.slug==='accessshield'?'/tools/access-checker/':'#features'}">${p.slug==='accessshield'?'Try the free checker':'Explore the product'}</a></div><p class="plan-summary">App Store listing in preparation</p></div>${scene(p,concept)}</section><div class="product-links" aria-label="On this page"><a href="#features">Product</a><a href="#setup">How it works</a><a href="#notify">Launch notification</a><a href="#faq">Questions</a></div><section id="features"><div class="container"><div class="section-head"><div class="section-kicker">Built around the work</div><h2>${p.slug==='accessshield'?'Review a storefront finding.':'What support needs to know.'}</h2></div><div class="feature-grid">${p.features.map(([h,t])=>`<article class="card"><h3>${esc(h)}</h3><p>${esc(t)}</p></article>`).join('')}</div></div></section>${walkthrough(p)}<section id="setup" class="route-band"><div class="container"><div class="section-head"><div class="section-kicker">What’s next</div><h2>Be there from the beginning.</h2></div><ol class="setup-grid"><li class="card"><span class="step-number">01</span><h3>Leave your email</h3><p>Request a launch notification for ${p.name}.</p></li><li class="card"><span class="step-number">02</span><h3>Hear when it’s ready</h3><p>We’ll email when the app is publicly available.</p></li><li class="card"><span class="step-number">03</span><h3>Choose your next step</h3><p>Review the released features and plans before installing.</p></li></ol></div></section><section id="notify" class="signup-section"><div class="container"><div class="section-head"><div class="section-kicker">Stay in the loop</div><h2>A useful update.<br>When it’s ready.</h2></div>${form}</div></section><section id="faq" class="route-band"><div class="container"><div class="section-head"><div class="section-kicker">Questions</div><h2>Before the launch.</h2></div><div class="faq-list"><details><summary>Can I install ${p.name} today?</summary><p>The public Shopify App Store listing is in preparation. Leave your email above to hear when it is available.</p></details><details><summary>What will you email me?</summary><p>A launch notification for ${p.name}. This does not subscribe you to a newsletter. You can cancel by emailing support@attahirlabs.com.</p></details><details><summary>Are the features and plans final?</summary><p>The page describes the product direction. Review the released Shopify listing for available features, prices, and terms before installing.</p></details><details><summary>How can I reach the team?</summary><p>Email <a href="mailto:support@attahirlabs.com">support@attahirlabs.com</a> or visit our <a href="/contact.html">contact page</a>.</p></details></div></div></section></main>`;
 html=html.replace(/<nav\b[\s\S]*?<\/nav>/,productNav(p)).replace(/<main\b[\s\S]*?<\/main>/,main).replace(/<footer\b[\s\S]*?<\/footer>/,productFooter(p)).replace(/<body[^>]*>/,`<body data-product="${p.slug}" data-page="product">`);
 if(!html.includes('/apps/product-pages.css'))html=html.replace('</head>','<link rel="stylesheet" href="/apps/product-pages.css?v=20260913">\n</head>');
 write(file,html);
}
for(const file of publicPages(root)){
 let html=fs.readFileSync(file,'utf8');
 if(!html.includes('</head>')||!/<nav\b/.test(html))continue;
 const relative=path.relative(root,file);
 if(relative==='index.html'||relative==='web-design/start/index.html')continue;
 if(!html.includes('class="product-nav"'))html=html.replace(/<nav\b[\s\S]*?<\/nav>/,nav=>{
  const scopedNav=nav.replace('<a href="/duty/"><strong>Duty calculator</strong><span>Import duty and landed-cost estimates</span>', '<a href="/duty/"><strong>Duty calculator</strong><span>For supported U.S. quartz surface imports</span>');
  return scopedNav.includes('href="/web-design/"')?scopedNav:scopedNav.replace('<li><a href="/blog/">Blog</a></li>','<li><a href="/web-design/">Web design</a></li><li><a href="/blog/">Blog</a></li>');
 });
 const type=/^apps\/[^/]+\/index.html$/.test(relative)?'product':relative==='blog/index.html'?'blog-index':relative.startsWith('blog/')?'article':relative==='index.html'?'home':relative==='web-design/index.html'?'services':'utility';
 if(type==='home'){
  html=html.replace('<h1>Build a better<br>e-commerce<br>business.</h1>','<h1>Better stores.<br>Smarter commerce.</h1>');
  html=html.replace('Web design, Shopify store setup, and apps for inventory, imports, and expiry.</p>','Shopify apps, web design, and store setup for your next stage of growth.</p>');
  html=html.replace('<h2>Better tools for the decisions that matter.</h2>','<h2>One suite. More possibilities.</h2>');
  html=html.replace('<h2>Your next chapter.<br>Built around your brand.</h2>','<h2>Your brand.<br>Beautifully built.</h2>');
  html=html.replace(/<div class="service-list">[\s\S]*?<\/div><\/div><\/section>/,`${storefrontShowcase()}<\/div><\/section>`);
  if(!html.includes('class="studio-service-links"'))html=html.replace('Explore web design <span aria-hidden="true">↗</span></a></div>', 'Explore web design <span aria-hidden="true">↗</span></a><div class="studio-service-links"><a href="/web-design/#website-design">Website design</a><a href="/web-design/#shopify-setup">Shopify setup</a><a href="/web-design/#storefront-redesign">Storefront redesign</a></div></div>');
  html=html.replace(/\/assets\/commerce\/hero.js\?v=[^"\s]+/g,'/assets/commerce/hero.js?v=20261003');
 }
 if(type==='services'){
  html=html.replace(/<figure class="storefront-scene"[\s\S]*?<\/figure>/,storefrontShowcase(true));
  html=html.replace('<h1>A website that<br>feels like you.<br>Ready for what’s next.</h1>','<h1>Your brand.<br>Beautifully built.</h1>');
 }
 if(type==='blog-index'&&!html.includes('class="studio-journal-head"'))html=html.replace(/(<h1>[\s\S]*?<\/h1>\s*<p class="subtitle">[\s\S]*?<\/p>)/, '<header class="studio-journal-head"><div class="section-kicker">The field notes</div>$1</header>');
 html=html.replace(/<link rel="stylesheet" href="\/assets\/studio.css[^>]*>\s*/g,'').replace(/<link rel="preload" href="\/assets\/fonts\/manrope-latin.woff2"[^>]*>\s*/g,'');
 html=html.replace(/<link rel="stylesheet" href="\/assets\/vector.css[^>]*>\s*/g,'').replace(/<script defer src="\/assets\/vector.js[^>]*><\/script>\s*/g,'');
 html=html.replace('</head>','<link rel="stylesheet" href="/assets/vector.css?v=20260922">\n<script defer src="/assets/vector.js?v=20260922"></script>\n</head>');
 if(relative==='index.html'&&html.includes('data-commerce-hero')){
  html=html.replace(/<link rel="stylesheet" href="\/assets\/commerce\/hero.css[^>]*>\s*/g,'');
  html=html.replace('</head>','<link rel="stylesheet" href="/assets/commerce/hero.css?v=20260922h">\n</head>');
 }
 html=html.replace('</head>','<link rel="preload" href="/assets/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="stylesheet" href="/assets/studio.css?v=20261003">\n</head>');
 html=html.replace(/<body([^>]*)>/,(_,attrs)=>`<body${attrs.replace(/ data-page="[^"]*"/g,'')} data-page="${type}">`);
 if(!html.includes('class="skip-link"')){
  const main=html.match(/<(main|article)\b([^>]*)>/);
  if(main){const id=main[2].match(/id="([^"]+)"/)?.[1]||'main';if(!/id=/.test(main[2]))html=html.replace(main[0],`<${main[1]}${main[2]} id="main">`);html=html.replace(/(<body[^>]*>)/,`$1\n<a class="skip-link" href="#${id}">Skip to content</a>`);}
 }
 write(file,html);
}
