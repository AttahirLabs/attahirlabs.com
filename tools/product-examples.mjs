// A complete example is readable before JS. The browser updates the same numbers.
const scene = {
  shelflife: 'product-batch-tracking-and-fefo-for-shopify',
  storechronicle: 'schedule-shopify-markdowns-with-a-minimum-price',
  accessshield: 'is-shopify-ada-compliant-2026',
  warrantytracker: 'shopify-warranty-management-what-merchants-need-to-track',
};
const choices = (title, values, initial) => `<div class="sandbox-choice" hidden>
  <span>${title}</span><div role="group" aria-label="${title}">${values.map(([v, t]) => `<button type="button" aria-pressed="${v === initial}" data-option="${v}">${t}</button>`).join('')}</div>
</div>`;
const illustrations = {
  shelflife: {
    title: 'Green tea · 12 pack',
    context: 'Main shelf · March 2027',
    control: choices(
      'Units to pick',
      [6, 12, 18, 30].map((n) => [n, n]),
      18,
    ),
    example: `<div class="lot">
      <div><strong>TEA-A</strong><span>12 available · Expires Apr 15</span></div><b data-pick-a>Pick 12</b>
      <div class="fill"><i style="width:100%"></i></div></div>
    <div class="lot">
      <div><strong>TEA-B</strong><span>30 available · Expires Jun 1</span></div><b data-pick-b>Pick 6</b>
      <div class="fill"><i style="width:20%"></i></div></div>`,
    result: 'For 18 units, pick 12 from TEA-A first, then 6 from TEA-B.',
    note: 'Both lots are eligible. Your team updates quantities as stock moves.',
  },
  tariffshield: {
    title: 'Canvas tote · Sand',
    scene: '/assets/apps/tariffshield/harbor.webp',
    context: '$80 selling price · $40 unit cost',
    control: choices(
      'Import charge per tote',
      [
        [8, '$8'],
        [12, '$12'],
        [16, '$16'],
      ],
      12,
    ),
    example: `<div class="split-metrics"><div><span>Left per unit</span><strong data-profit>$28</strong></div><div><span>Margin</span><strong data-margin>35%</strong></div></div>
    <div class="stack" aria-hidden="true"><i style="width:50%"></i><i style="width:15%"></i><i style="width:35%"></i></div>
    <div class="stack-key"><span>Unit cost</span><span>Import charge</span><span>Margin</span></div>`,
    result: 'With a $12 import charge, a price of $86.67 restores your 40% margin.',
    note: 'Sample amounts in USD, before other costs. No duty rate is calculated and no prices are changed.',
  },
  storechronicle: {
    title: 'Canvas Tee · Medium',
    context: 'Product update · Actor unknown',
    control: choices(
      'Price in Shopify now',
      [
        [36, 'Still $36'],
        [35, 'Now $35'],
      ],
      36,
    ),
    example: `<div class="trail"><div><span>Before</span><strong>$48</strong></div><div><span>10:15 UTC</span><strong>$36</strong></div><div><span>Current</span><strong data-now>$36</strong></div></div>`,
    result: 'The current price still matches the record. Preview the earlier $48 price.',
    note: 'This example only compares prices. A preview leaves your store unchanged.',
  },
};
export function productExample(p) {
  const item = illustrations[p.slug];
  const title = item?.title || p.title;
  return `<div class="sandbox"${item ? ' id="tour-example"' : ''} data-example="${p.slug}" role="group" aria-label="${p.name} ${item ? 'example' : 'concept'}">
    <div class="sandbox-scene">
      <img src="${item?.scene || `/assets/blog/${scene[p.slug]}/thumb.webp`}" alt="" width="640" height="360">
      <div><span>${item ? 'Sample data' : 'App concept'}</span><strong>${title}</strong>${item ? `<p>${item.context}</p>` : ''}</div>
    </div>
    <div class="sandbox-body">${
      item
        ? `${item.control}
      <div aria-live="polite" aria-atomic="true">${item.example}
        <p class="sandbox-answer">${item.result}</p>
      </div><p class="sandbox-note">${item.note}</p>`
        : `<dl>${p.rows.map(([key, val]) => `<div><dt>${key}</dt><dd>${val}</dd></div>`).join('')}</dl>
       <p class="sandbox-answer">${p.slug === 'accessshield' ? 'Connect the visible label to the input so a screen reader can announce it.' : 'The switch is within the coverage period. Review the photo before promising a replacement.'}</p>
       <p class="sandbox-note">Fictional example · App in development</p>`
    }
    </div>
  </div>`;
}
