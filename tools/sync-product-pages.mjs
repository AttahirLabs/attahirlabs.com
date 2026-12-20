import fs from 'node:fs';
import {productNav, productFooter, scene, walkthrough} from './design-components.mjs';
import {studioPreview} from './studio-components.mjs';
import {applyCinematic} from './cinematic-components.mjs';
import {cinematicHomeCards,cinematicUpcomingApps} from './cinematic-home-components.mjs';
import {syncNavyHome} from './navy-home-components.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'data/public-apps.json'),'utf8'));
const check=process.argv.includes('--check');
const showAvailabilityNotice=p=>Boolean(p.availabilityNotice)&&p.showAvailabilityNotice!==false;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list=items=>`<ul>${items.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`;
const install=(p,where='app_page_hero')=>`${p.listing}?utm_source=attahirlabs&utm_medium=website&utm_campaign=${p.slug}&utm_content=${where}`;
const cta=(p,where)=>`<a class="btn btn-primary" href="${esc(install(p,where))}" rel="noopener" target="_blank">${esc(p.ctaLabel || (p.availabilityNotice?`View ${p.name} on Shopify`:`Install ${p.name}`))}</a>`;
const intro=(k,h,p='')=>`<div class="section-head"><div class="section-kicker">${esc(k)}</div><h2>${esc(h)}</h2>${p?`<p class="section-copy">${esc(p)}</p>`:''}</div>`;
const section=(id,content,band=false)=>`<section id="${id}"${band?' class="route-band"':''}><div class="container">${content}</div></section>`;
function main(p){
 const heading=`<div class="product-heading"><img class="${p.slug==='shelflife'?'shelflife-hero-icon':'product-icon'}" src="${p.icon}" alt="${esc(p.iconAlt)}" width="48" height="48"><span>${esc(p.name)}</span></div>`;
 const hero=`<section class="page-hero product-hero"><div class="container hero-copy"><div class="eyebrow">Available on the Shopify App Store</div>${heading}<h1>${esc(p.headline)}</h1>${showAvailabilityNotice(p)?`<div class="availability-notice"><strong>Current availability:</strong> ${esc(p.availabilityNotice)}</div>`:''}<p class="lede">${esc(p.description)}</p>${p.scopeNote?`<p class="section-copy">${esc(p.scopeNote)}</p>`:''}<div class="button-row">${cta(p,'app_page_hero')}<a class="btn btn-secondary" href="#features">Explore features <span aria-hidden="true">↗</span></a></div><p class="plan-summary">${esc(p.priceSummary)}<br><span>${esc(p.trialSummary)}</span></p></div>${scene(p,studioPreview(p))}</section>`;
 const links=`<div class="product-links" aria-label="On this page"><a href="#features">Features</a>${p.slug==='stockclearance'?'<a href="#stock-reviews">Stock reviews</a><a href="#automatic-markdowns">Automatic markdowns</a>':''}${p.screenshots?.length?'<a href="#screenshots">Screenshots</a>':''}<a href="#setup">Getting started</a><a href="#pricing">Pricing</a><a href="#faq">Questions</a></div>`;
 const features=section('features',intro('What you can do',p.workflowTitle)+`<div class="feature-grid">${p.features.map(([h,t])=>`<article class="card"><h3>${esc(h)}</h3><p>${esc(t)}</p></article>`).join('')}</div>`);
 const screenshots=p.screenshots?.length?section('screenshots',intro('Inside the app',`Take a closer look at ${p.name}.`,p.screenshotNotice || (p.availabilityNotice?'Screenshots show historical interface examples. Calculation features shown are paused.':'Open any image to view the details. Screenshots show example data and the interface published in our Shopify listing.'))+`<div class="screenshot-grid">${p.screenshots.map(s=>`<figure><a href="${s.src}" target="_blank" rel="noopener" aria-label="View full-size screenshot: ${esc(s.alt)}"><img src="${s.src}" alt="${esc(s.alt)}" width="${s.width || 1280}" height="${s.height || 720}" loading="lazy"></a><figcaption>${esc(s.alt)}</figcaption></figure>`).join('')}</div>`,true):'';
 const setup=section('setup',intro('Getting started',p.slug==='stockclearance'?'How to put one size on sale.':'Set up your first useful workflow.',p.setupDescription)+`<ol class="setup-grid">${p.steps.map(([h,t],i)=>`<li class="card"><span class="step-number">0${i+1}</span><h3>${esc(h)}</h3><p>${esc(t)}</p></li>`).join('')}</ol>`);
 const pricing=section('pricing',intro('Pricing',p.pricingHeading || 'Choose the plan that fits your work.',p.pricingDescription || 'All prices are in USD. Review current prices, trial eligibility, and billing terms on Shopify before subscribing.')+`${showAvailabilityNotice(p)?`<div class="availability-notice"><strong>Before subscribing:</strong> ${esc(p.availabilityNotice)}</div>`:''}<div class="pricing-grid">${p.plans.map(plan=>`<article class="card plan-card"><h3>${esc(plan.name)}</h3><p class="plan-price">${plan.price===0?'Free':`$${plan.price}<span> / ${plan.period}</span>`}</p><p class="plan-cycle">${plan.alternate?`or $${plan.alternate}/year`:plan.price===0?'No subscription charge':`Billed ${plan.period==='year'?'annually':'monthly'}`}</p>${plan.trialDays?`<p class="trial-note">${plan.trialDays}-day free trial</p>`:''}${list(plan.features)}<a class="btn btn-secondary" href="${esc(install(p,'app_page_cta'))}" target="_blank" rel="noopener">View ${esc(plan.name)} on Shopify</a></article>`).join('')}</div>${p.planCoverageNote?`<p class="section-copy">${esc(p.planCoverageNote)}</p>`:''}<p class="pricing-source">Pricing checked ${esc(p.pricingChecked || 'September 13, 2026')}. <a href="${esc(install(p,'app_page_cta'))}" target="_blank" rel="noopener">See the Shopify listing</a>.</p>`,true);
 const faq=section('faq',intro('Common questions',`Before you install ${p.name}.`)+`<div class="faq-list">${p.faqs.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`);
 const dataTitle=p.slug==='stockclearance'?'Built for reviewed variant clearance.':'Know how your store data is used.';
 const footer=section('next',intro('Your next step',dataTitle)+`<p class="section-copy">Read the <a href="/privacy.html#${p.slug}">${esc(p.name)} privacy disclosure</a> and <a href="/terms.html">${esc(p.termsLabel || 'subscription terms')}</a>, or contact <a href="mailto:support@attahirlabs.com">support@attahirlabs.com</a> for help.</p><div class="button-row">${cta(p,'app_page_footer')}<a class="btn btn-secondary" href="${p.guide}">${esc(p.guideLabel)}</a></div>`,true);
 const details=p.detailsFile?fs.readFileSync(path.join(root,p.detailsFile),'utf8').trim():'';
 return `<main class="product-page" id="main">\n${[hero,links,features,walkthrough(p),setup,screenshots,pricing,...(details?[details]:[]),faq,footer].join('\n')}\n</main>`;
}
function schemas(p){return [
 {'@context':'https://schema.org','@type':'SoftwareApplication',name:p.listingName,applicationCategory:'BusinessApplication',operatingSystem:'Shopify',url:`https://attahirlabs.com/apps/${p.slug}/`,description:p.description,...(p.slug==='stockclearance'?{image:'https://attahirlabs.com/assets/apps/stockclearance/stock-reviews.png',featureList:p.features.map(([name])=>name),publisher:{'@type':'Organization',name:'Attahir Labs',url:'https://attahirlabs.com/'}}:{}),offers:p.plans.flatMap(plan=>[{name:plan.name,'@type':'Offer',price:String(plan.price),priceCurrency:catalog.currency,url:p.listing,description:plan.price===0?'Free plan':`${plan.period==='year'?'Annual':'Monthly'} billing${plan.trialDays?`; ${plan.trialDays}-day free trial`:''}`},...(plan.alternate?[{'@type':'Offer',name:`${plan.name} annual`,price:String(plan.alternate),priceCurrency:catalog.currency,url:p.listing,description:`Annual billing; ${plan.trialDays}-day free trial`}]:[])])},
 {'@context':'https://schema.org','@type':'FAQPage',mainEntity:p.faqs.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))}
 ].map(s=>`<script type="application/ld+json">\n${JSON.stringify(s,null,2)}\n</script>`).join('\n');}
function write(relative,content){const file=path.join(root,relative);const before=fs.readFileSync(file,'utf8');content=applyCinematic(content,relative);if(content===before)return;if(check){console.error(`${relative} differs from the product reference; run node tools/sync-product-pages.mjs`);process.exitCode=1;}else fs.writeFileSync(file,content);}
for(const p of catalog.products){
 const relative=`apps/${p.slug}/index.html`;let html=fs.readFileSync(path.join(root,relative),'utf8');
 html=html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/g,'');
 html=html.replace(/<nav\b[\s\S]*?<\/nav>/,productNav(p)).replace(/<footer\b[\s\S]*?<\/footer>/,productFooter(p));
 html=html.replace(/<body[^>]*>/,`<body data-product="${p.slug}" data-page="product">`);
 html=html.replace(/<main(?:\s[^>]*)?>[\s\S]*?<\/main>/,main(p));
 if(p.pageTitle){
  html=html.replace(/<title>[\s\S]*?<\/title>/,`<title>${esc(p.pageTitle)}</title>`);
  html=html.replace(/<meta property="og:title" content="[^"]*">/,`<meta property="og:title" content="${esc(p.pageTitle)}">`);
 }
 html=html.replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${esc(p.metaDescription || p.description)}">`);
 html=html.replace(/<meta property="og:description" content="[^"]*">/,`<meta property="og:description" content="${esc(p.metaDescription || p.description)}">`);
 html=html.replace(/<link rel="stylesheet" href="\/apps\/product-pages\.css[^"]*">\s*/g,'');
 const marker=html.includes('<link rel="stylesheet" href="/assets/vector.css')?'<link rel="stylesheet" href="/assets/vector.css':'</head>';
 html=html.replace(marker,`<link rel="stylesheet" href="/apps/product-pages.css?v=20260913">\n${schemas(p)}\n${marker}`);
 write(relative,html);
}
const displayOrder=['stockclearance','shelflife','tariffshield','storechronicle'];
const cardProducts=[...catalog.products].sort((a,b)=>displayOrder.indexOf(a.slug)-displayOrder.indexOf(b.slug));
const cards=cardProducts.map((p,i)=>`<article class="card app-card" data-app="${p.slug}" data-reveal><span class="app-number">0${i+1}</span><div class="app-heading"><img class="app-icon" src="${p.icon}" alt="${p.slug==='shelflife'?'ShelfLife app icon':esc(p.iconAlt)}" width="48" height="48"><div><span class="tag tag-live">Shopify App Store</span><h3><a href="/apps/${p.slug}/">${p.name} <span class="row-arrow" aria-hidden="true">↗</span></a></h3></div></div><p class="app-benefit">${esc(p.homeHeadline || p.headline)}</p><p class="app-description">${esc(p.summary)}</p>${showAvailabilityNotice(p)?`<p class="availability-notice"><strong>Current availability:</strong> ${esc(p.availabilityNotice)}</p>`:''}<div class="row-preview" aria-hidden="true">${p.screenshots?.length?`<img src="${p.screenshots[0].src}" alt="" width="1280" height="720" loading="lazy">`:`<strong>${esc(p.previewTitle)}</strong><span>Illustrative workflow · Example data</span>`}</div>${p.historicalScreenshots?`<p class="section-copy">Historical interface · Not current guidance.</p>`:''}${list(p.homeFeatures)}<p class="home-plan-summary">${esc(p.priceSummary)}<br><span>${esc(p.trialSummary)}</span></p><div class="button-row"><a class="btn btn-dark" href="${esc(install(p,'homepage_public_apps'))}" rel="noopener" target="_blank">${esc(p.ctaLabel || (p.availabilityNotice?`View ${p.name} on Shopify`:`Install ${p.name}`))}</a><a class="btn btn-light" href="/apps/${p.slug}/">Features &amp; pricing</a></div></article>`).join('\n');
const homePreviews={
 stockclearance:'<strong>Aging stock</strong><div class="sample-bar"><span>0–30 days</span><i style="--bar:25%"></i></div><div class="sample-bar"><span>31–60 days</span><i style="--bar:48%"></i></div><div class="sample-bar"><span>61–90 days</span><i style="--bar:65%"></i></div><div class="sample-bar"><span>90+ days</span><i style="--bar:88%"></i></div>',
 tariffshield:'<strong>Tariff data under review</strong><div><span>Current analysis</span><b>Paused</b></div><div><span>Exact Duty</span><b>Paused</b></div><div><span>Historical records</span><b>Visible</b></div><div><span>Price updates</span><b>Paused</b></div>',
 shelflife:'<strong>Batch overview</strong><div><span>Green tea capsules</span><b>120</b></div><div><span>Vitamin D3</span><b>56</b></div><div><span>Collagen powder</span><b>320</b></div><div><span>Next step</span><b>Review expiry</b></div>'
};
let previewIndex=0;
const homeCards=cards.replace('<p class="section-copy">Historical interface · Not current guidance.</p>','').replace(/<div class="row-preview" aria-hidden="true">[\s\S]*?<\/div>/g,()=>`<div class="row-preview sample-preview" aria-hidden="true">${cardProducts[previewIndex].homePreview || homePreviews[cardProducts[previewIndex].slug]}<small>${cardProducts[previewIndex++].homePreviewLabel || 'Illustrative data'}</small></div>`);
function syncHomeOrganization(html){
 let organizationCount=0;
 const next=html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g,(match,open,body,close)=>{
  const schema=JSON.parse(body);
  if(schema['@type']!=='Organization')return match;
  organizationCount++;
  schema.sameAs=catalog.products.map(p=>p.listing);
  schema.makesOffer=catalog.products.map(p=>({
   '@type':'Offer',itemOffered:{'@type':'SoftwareApplication',name:p.name,applicationCategory:'BusinessApplication',operatingSystem:'Shopify'},
   url:p.listing,price:String(Math.min(...p.plans.map(plan=>plan.price))),priceCurrency:catalog.currency
  }));
  return open+'\n'+JSON.stringify(schema,null,2).split('\n').map(line=>'    '+line).join('\n')+'\n    '+close;
 });
 if(organizationCount!==1)throw new Error('Homepage must have exactly one Organization schema');
 return next;
}
const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
if(home.includes('data-design="navy-district"')){
 write('index.html',syncHomeOrganization(syncNavyHome(home,catalog)));
}else if(home.includes('data-design="cinematic-commerce"')){
 const updated=home.replace(/<!-- public-app-cards:start -->[\s\S]*?<!-- public-app-cards:end -->/,`<!-- public-app-cards:start -->\n${cinematicHomeCards(catalog.products)}\n<!-- public-app-cards:end -->`).replace(/<!-- upcoming-apps:start -->[\s\S]*?<!-- upcoming-apps:end -->/,`<!-- upcoming-apps:start -->\n${cinematicUpcomingApps(catalog.unlistedApps || [])}\n<!-- upcoming-apps:end -->`).replace(/\b\d+ public apps\b/g,`${catalog.products.length} public apps`);
 write('index.html',syncHomeOrganization(updated));
}else if(process.argv.includes('--legacy-home')){
 write('index.html',syncHomeOrganization(home.replace(/<!-- public-app-cards:start -->[\s\S]*?<!-- public-app-cards:end -->/,`<!-- public-app-cards:start -->\n${homeCards}\n<!-- public-app-cards:end -->`).replace(/\b\d+ public apps\b/g,`${catalog.products.length} public apps`)));
}
const hub=fs.readFileSync(path.join(root,'apps/index.html'),'utf8');
const hubCards=cards.replaceAll('btn-dark','btn-primary').replaceAll('btn-light','btn-secondary').replaceAll('homepage_public_apps','apps_hub_hero');
write('apps/index.html',hub.replace(/<!-- public-app-cards:start -->[\s\S]*?<!-- public-app-cards:end -->/,`<!-- public-app-cards:start -->\n${hubCards}\n<!-- public-app-cards:end -->`));
