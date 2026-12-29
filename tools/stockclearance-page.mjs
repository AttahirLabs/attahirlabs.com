import { productHeading, productStage } from './design-components.mjs';
// Ship complete examples as HTML, then enhance the controls in the browser.
const examples = [
  {
    label: 'One size',
    photo: 'sweater',
    title: 'Everyday knit',
    description: 'Size M · 2 sold this month',
    choices: [10, 20, 25],
    initial: 2,
    headings: ['Size', 'Original', 'Sale', 'Discount'],
    rows: [
      ['S', 48, false],
      ['M', 48, true],
      ['L', 48, false],
    ],
    note: 'Preview a discount on size M. The other sizes stay at $48.',
  },
  {
    label: 'Flash sale',
    photo: 'mugs',
    title: 'Stoneware mug set',
    description: '7-day sale · Both sizes',
    choices: [10, 20, 30],
    initial: 2,
    headings: ['Size', 'Original', 'Sale', 'After sale'],
    rows: [
      ['Small', 80, true],
      ['Large', 90, true],
    ],
    note: 'StockClearance checks the sale price before restoring the original. Later edits go to review.',
  },
  {
    label: 'Automatic',
    photo: 'lamp',
    title: 'Vintage desk lamp',
    description: 'Active · 1 variant · 1 unit in stock',
    choices: [5, 15, 25],
    days: [30, 91, 151],
    initial: 1,
    headings: ['Age', 'Original', 'Price', 'Discount'],
    rows: [['Day 91', 100, true]],
    note: 'Age starts when Shopify creates the product. Each stage uses the original price. The final price holds until the program ends.',
  },
];
function examplePanel(ex, i) {
  const { choices, initial, days } = ex;
  return `<div data-panel id="demo-panel-${i}">
    <div class="item">
      ${
        ex.photo === 'sweater'
          ? '<span class="photo sample-knit" aria-hidden="true"><img src="/assets/district/sweater-detail.webp" alt="" width="400" height="267"><strong>M</strong></span>'
          : '<img class="photo" loading="lazy" fetchpriority="low" src="/assets/apps/stockclearance/sample-' +
            ex.photo +
            '.webp" alt="" width="112" height="112">'
      }
      <div><h3>${ex.title}</h3><p class="sub">${ex.description}</p>
        <div class="values" role="group" aria-label="${days ? 'Product age' : 'Discount'}" hidden>
          ${choices.map((v, j) => `<button type="button" data-discount="${v}" aria-pressed="${j === initial}">${days ? 'Day ' + days[j] : v + '%'}</button>`).join('')}
        </div>
      </div>
    </div>
    <table aria-label="${ex.label} price comparison" aria-live="polite" aria-atomic="true">
      <thead><tr>${ex.headings.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
      <tbody>${ex.rows.map(([label, price, selected]) => `<tr${selected ? ' data-original="' + price + '"' : ''}><th scope="row"${days ? ' data-age' : ''}>${label}</th><td>$${price}</td><td class="price">$${selected ? (price * (100 - choices[initial])) / 100 : price}</td><td${ex.photo !== 'mugs' && selected ? ' data-percent' : ''}>${ex.photo === 'mugs' ? '$' + price : selected ? choices[initial] + '%' : 'None'}</td></tr>`).join('')}</tbody>
    </table>
    <p class="info">${ex.note}</p>
  </div>`;
}

function calculator() {
  return `<section id="calculator" class="estimate" aria-labelledby="estimate-title">
    <div class="shell pair" data-reveal>
      <div><p class="kicker">Inventory cost calculator</p><h2 id="estimate-title">How much cash is tied up in slow sellers?</h2>
      <p>Use one product or a group with the same unit cost and selling price. Adjust the example to compare your cost with a potential sale.</p>
      <p class="fine">Estimates in USD. Assumes every unit sells. Excludes tax, fees, shipping, refunds and other discounts.</p></div>
      <div class="numbers">
        <noscript><p>For 40 units bought at $20, you have $800 tied up. A 20% discount on a $50 price leaves $40 per unit, or $1,600 if all 40 sell. Enable JavaScript to try your own figures.</p></noscript>
        <div class="calc-fields" hidden>
        <div class="inputs">
        <label>Units on hand<input id="units" type="number" inputmode="numeric" required min="0" max="1000000" step="1" value="40"></label>
        <label>Cost per unit ($)<input id="cost" type="number" inputmode="decimal" required min="0" step=".01" max="1000000" value="20"></label>
        <label>Retail price ($)<input id="retail" type="number" inputmode="decimal" required min="0" step=".01" max="1000000" value="50"></label>
        <label>Discount (%)<input id="discount" type="number" inputmode="numeric" required min="0" max="100" step="1" value="20"></label>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <p id="calc-error" hidden></p>
          <dl><div><dt>Inventory at cost</dt><dd id="tied"></dd></div>
          <div><dt>Sale price per unit</dt><dd id="unit-sale"></dd></div>
          <div><dt>Potential sales</dt><dd id="total"></dd></div>
          <div><dt>Sales minus product cost</dt><dd id="difference"></dd></div></dl>
        </div>
        <p class="fine">Calculated on this device. No store connection needed.</p></div>
      </div>
    </div>
  </section>`;
}

export function stockClearancePage(p, { cta, esc, install, details }) {
  const [lead, rest] = p.headline.split('. ');
  const images = p.screenshots
    .map(
      ({ src, alt, width, height }) =>
        `<figure><a href="${src}" target="_blank" rel="noopener"><img src="${src}" width="${width}" height="${height}" loading="lazy" alt="${esc(alt)}"></a><figcaption>${esc(alt)}</figcaption></figure>`,
    )
    .join('\n');
  const titles = [
    'How do I find slow sellers?',
    'Who should use automatic markdowns?',
    'How do I review prices?',
  ];
  const setupLinks = ['#stock-reviews', '#automatic-markdowns', '#price-preview-video'];
  return `<main id="main" class="sc">
<div class="top">
  <div class="shell opening">
    <div class="hero">
      ${productHeading(p)}
      <h1><span>${esc(lead)}.</span> <span>${esc(rest.replace(' at full price.', ''))}</span> <em>at full price.</em></h1>
      <p class="lede">${esc(p.description)}</p>
      <div class="ctas"><a class="store" target="_blank" rel="noopener" href="${esc(install(p, 'app_page_hero'))}">Install on Shopify</a>
      <a class="video" href="#price-preview-video"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M10 8 16 12 10 16Z" fill="currentColor" stroke="none"/></svg>45-second demo</a></div>
      <p class="note"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 2 3 6v6q1 6 9 10 8-4 9-10V6Z"/><path d="m8 12 3 3 5-6"/></svg>Free plan available. Scans and previews leave prices unchanged.</p>
    </div>
    <div class="sample-box" id="walkthrough" data-demo aria-label="Markdown examples" role="region">
      <div class="split"><h2>Try a markdown</h2><span class="sample">Sample data</span></div>
      <div class="tabs" role="group" aria-label="Choose an example">${examples.map((ex, i) => `<button type="button" data-step="${i}" aria-controls="demo-panel-${i}" aria-pressed="${i === 0}">${ex.label}</button>`).join('')}</div>
      ${examples.map(examplePanel).join('\n')}
    </div>
  </div>
</div>
<nav class="shortcuts" aria-label="On this page">${titles.map((title, i) => `<a href="${setupLinks[i]}">${title}</a>`).join('')}<a href="#calculator">Inventory calculator</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a></nav>
<section id="setup"><div class="shell"><p class="kicker">Getting started</p><h2>Plan a sale in three steps.</h2>
<ol class="three" data-reveal>${p.steps.map(([title, text], i) => `<li><span>0${i + 1}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></li>`).join('')}</ol></div></section>
${calculator()}
${details}
<section id="features"><div class="shell"><p class="kicker">Features</p><h2>Run a sale on your terms.</h2>
<div class="three" data-reveal>${p.features.map(([title, text]) => `<article><h3>${esc(title)}</h3><p>${esc(text)}</p></article>`).join('')}</div></div></section>
<section id="screenshots"><div class="shell"><div class="section-head scene-intro">${productStage(p)}<p class="kicker">Inside the app</p><h2>Explore six clearance examples.</h2><p>${esc(p.screenshotNotice)}</p></div>
<div class="gallery">${images}</div></div></section>
<section id="pricing"><div class="shell pair" data-reveal><div><p class="kicker">Pricing</p><h2>${esc(p.pricingHeading)}</h2><p>${esc(p.pricingDescription)}</p></div>
<div><h3>Free plan</h3><ul>${p.plans[0].features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul><a class="store" href="${esc(install(p, 'app_page_cta'))}" target="_blank" rel="noopener">View on Shopify</a></div></div></section>
<section id="faq"><div class="shell pair" data-reveal><div><p class="kicker">Common questions</p><h2>Before you install StockClearance.</h2><p>A campaign supports up to 2,048 selected variants, subject to your store’s settings. <a href="${esc(p.guide)}">${esc(p.guideLabel)}</a>.</p></div>
<div>${p.faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}</div></div></section>
<section id="next"><div class="shell pair" data-reveal><div><h2>Find your first slow seller.</h2><p>Start with a scan. Review the prices before you approve a sale.</p>
<p class="fine"><a href="/privacy.html#stockclearance">Privacy</a> · <a href="/terms.html">Terms</a> · <a href="mailto:support@attahirlabs.com">Contact support</a></p></div>
<div>${cta(p, 'app_page_footer')}</div></div></section>
</main>`;
}
