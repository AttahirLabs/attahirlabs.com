// Static product components. Each step and its explanation remain available without JS.
export const escapeHTML = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
function examplePanel(step) {
  const code = step.code ? `<pre><code>${escapeHTML(step.code)}</code></pre>` : '';
  const reply = step.reply
    ? `<p><strong>What support can say</strong><br>“${escapeHTML(step.reply)}”</p>`
    : '';
  return `<div class="concept-step"><h3>${escapeHTML(step.title)}</h3><p>${escapeHTML(step.text)}</p>${code}${reply}</div>`;
}
export function productHeading(p) {
  return `<div class="product-brand"><img class="${p.slug === 'shelflife' ? 'shelflife-hero-icon' : 'product-icon'}" src="${p.icon}" alt="${escapeHTML(p.iconAlt || '')}" width="48" height="48"><span>${escapeHTML(p.name)}</span></div>`;
}
export function productStage(p) {
  return `<div class="exhibit" aria-hidden="true"><img src="/assets/district/products/${p.slug}.webp" width="900" height="600" alt="" loading="lazy" decoding="async"></div>`;
}
export function walkthrough(p) {
  const items = p.demo || p.steps;
  const panels = items
    .map(([heading, body], i) => {
      const screen = p.screenshots?.[i];
      const view = screen
        ? `<a href="${screen.src}" target="_blank" rel="noopener"><img src="${screen.src}" alt="${escapeHTML(screen.alt)}" width="${screen.width || 1280}" height="${screen.height || 720}" loading="lazy"></a>`
        : examplePanel(p.exampleSteps[i]);
      const context = screen
        ? i === 0 && p.heroScreenshot
          ? p.heroScreenshot.caption
          : screen.alt
        : 'Illustrative example · App in development';
      return `<figure id="demo-panel-${i}" class="demo-panel${i === 0 ? ' product-shot' : ''}" data-panel="${i}">
      <p class="step-copy"><strong>${escapeHTML(heading)}</strong> ${escapeHTML(body)}</p>
      ${view}<figcaption>${escapeHTML(context)}</figcaption>
    </figure>`;
    })
    .join('\n');
  return `<section class="walkthrough" id="walkthrough"><div class="container"${p.screenshots ? ' id="screenshots"' : ''}>
    <div class="section-head scene-intro">${productStage(p)}<div class="al-kicker">${p.listing ? 'Inside the app' : 'Worked example'}</div>
      <h2>${escapeHTML(p.walkthroughTitle)}</h2>
      <p class="section-copy">${escapeHTML(p.walkthroughDescription)}</p>
    </div>
    <div class="demo" data-demo>
      <div class="demo-controls" role="group" aria-label="Explore ${p.name} workflow">
        ${items.map(([h, t], i) => `<button type="button" data-step="${i}" aria-pressed="${i === 0}" aria-controls="demo-panel-${i}"><span class="demo-number">0${i + 1}</span><span><strong>${escapeHTML(h)}</strong><span>${escapeHTML(t)}</span></span></button>`).join('\n')}
      </div>
      <div class="demo-panels">${panels}</div>
    </div>
    ${p.screenshots ? `<p class="image-note">${escapeHTML(p.screenshotNotice || 'Screenshots show example data from the Shopify listing.')} Select an image to enlarge it.</p>` : ''}
    ${p.notifyLabel ? `<p class="button-row"><a class="al-link" href="#notify">${escapeHTML(p.notifyLabel)}</a></p>` : ''}
  </div></section>`;
}
