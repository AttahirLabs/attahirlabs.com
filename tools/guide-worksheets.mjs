// Embed the reader's worked example directly next to its arithmetic. No store or sign-up.
import { escapeHTML as esc } from './design-components.mjs';
const examples = {
  'post-holiday-overstock-shopify': [
    'cover',
    [32, 8, 4, 4],
    'Start with the red scarves. Then try eight available and sixteen sold over four weeks for green.',
  ],
  'dead-stock-clearance-q2-2026': [
    'cover',
    [24, 8, 4, 6],
    'Start with the medium sweaters. Try a faster week or a shorter selling season.',
  ],
  'dead-stock-prevention-guide-shopify-slow-movers': [
    'cover',
    [24, 8, 4, 4],
    'Use your supplier’s lead time for weeks ahead. Compare one variant at a time.',
  ],
  'schedule-shopify-markdowns-with-a-minimum-price': [
    'floor',
    [40, 24, 25, 25],
    'Try both stages for the $40 shirt. Change the planned discount to 15%, then back to 25%.',
  ],
  'how-to-calculate-landed-cost': [
    'landed',
    [100, 3, 800, 170, ''],
    'Three cracked planters leave 97 to sell. Add a confirmed charge to see the cost of each one change.',
  ],
  'amazon-fba-landed-cost-guide': [
    'landed',
    [1000, 0, 6000, 2130, 641.08],
    'The example includes $641.08 in duty and processing charges. Try 20 damaged units or clear the last field to see a subtotal.',
  ],
};
const specs = {
  cover: {
    title: 'Weeks of stock calculator',
    fields: [
      ['available', 'Available units', 1, 0, 10000000],
      ['sold', 'Units sold', 1, 0, 10000000],
      ['period', 'Weeks of sales', 1, 1, 520],
      ['ahead', 'Weeks ahead', 1, 1, 520],
    ],
    preview:
      'Divide available units by sales per week. For example, 24 units at two sales a week will last 12 weeks.',
    note: 'Assumes a steady sales pace with no new deliveries or returns. Projected sales round down to whole units. Zero sales give no reliable selling pace.',
  },
  floor: {
    title: 'Minimum sale price calculator',
    fields: [
      ['price', 'Regular price ($)', 100, 1, 99999999],
      ['cost', 'Unit cost ($)', 100, 1, 99999999],
      ['margin', 'Target gross margin (%)', 100, 0, 9999],
      ['discount', 'Planned discount (%)', 100, 0, 10000],
    ],
    preview:
      'A $24 item cost and 25% gross margin require a price of at least $32. A 25% cut from $40 would go below that floor.',
    note: 'The minimum is unit cost divided by one minus the margin, rounded up to a cent. This illustration excludes fees, taxes and extra checkout discounts. It changes no prices.',
  },
  landed: {
    title: 'Landed cost calculator',
    fields: [
      ['received', 'Units received', 1, 1, 10000000],
      ['damaged', 'Unsellable units', 1, 0, 10000000],
      ['goods', 'Product invoice ($)', 100, 0, 9999999999],
      ['inbound', 'Other inbound costs ($)', 100, 0, 9999999999],
      [
        'entry',
        'Confirmed duty and entry fees ($)',
        100,
        0,
        9999999999,
        'Leave blank if pending. Enter 0 only if confirmed.',
      ],
    ],
    preview:
      'Add the invoice and other known inbound costs. Divide by the number of sellable units. Until entry charges are confirmed, the result is a subtotal.',
    note: 'Use one currency throughout. Include each charge once. Other inbound costs can include freight, insurance and receiving. This worksheet uses amounts you enter and cannot determine import charges.',
  },
};
export function worksheet(slug) {
  if (!examples[slug]) throw Error('Missing worksheet for ' + slug);
  const [kind, values, caption] = examples[slug];
  const { title, fields, note, preview } = specs[kind];
  return `<section class="worksheet" data-sheet="${kind}" aria-labelledby="worksheet">
    <div class="sheet-head"><span>Try the example</span><button type="button" data-reset hidden>Reset example</button></div>
    <h2 id="worksheet">${esc(title)}</h2>
    <p data-instructions hidden>${esc(caption)}</p>
    <p data-paper>${esc(preview)}</p>
    <div class="sheet-fields" hidden>
      ${fields
        .map(
          ([id, label, scale, min, max, hint], n) => `<div${hint ? ' class="sheet-full"' : ''}>
        <label for="sheet-${id}">${esc(label)}</label>
        <input id="sheet-${id}" data-number="${id}" data-scale="${scale}" data-min="${min}" data-max="${max}" type="text" inputmode="${scale === 1 ? 'numeric' : 'decimal'}" autocomplete="off" spellcheck="false" value="${values[n]}"${hint ? ' aria-describedby="entry-hint"' : ' required'}>
        ${hint ? '<span id="entry-hint">' + esc(hint) + '</span>' : ''}
      </div>`,
        )
        .join('\n')}
    </div>
    <div class="sheet-result" role="status" aria-atomic="true" hidden></div>
    <p class="sheet-note">${esc(note)}</p>
  </section>`;
}
export function withWorksheet(slug, html) {
  const mark = '<!-- worksheet -->';
  if (Number(Boolean(examples[slug])) !== html.split(mark).length - 1)
    throw Error('Check worksheet location in ' + slug);
  return examples[slug] ? html.replace(mark, () => worksheet(slug)) : html;
}
export function sourceBody(html) {
  return html.replace(/<section class="worksheet"[\s\S]*?<\/section>/g, '<!-- worksheet -->');
}
