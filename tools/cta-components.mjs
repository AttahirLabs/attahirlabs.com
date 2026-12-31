// Intent links go straight to the promised destination, never another CTA.
export const PROJECT_FORM_PATH = '/web-design/start/';

export function applyCTAContract(html, relative) {
  // Strip decorations on legacy text buttons before resolving their destinations.
  // Keep nested content, URLs and instructional arrows in the article intact.
  html = html.replace(/(<(a|button)\b[^>]*>)([^<>]+)(<\/\2>)/gi, (_, open, tag, text, close) => {
    const label = text.replace(/^\s*[←⬅][\ufe0e\ufe0f]?\s*|\s*[↗→➡][\ufe0e\ufe0f]?\s*$/gu, '');
    return open + (label.trim() ? label : text) + close;
  });
  html = html.replace(/<a\b([^>]*\bhref=")([^"]*)("[^>]*)>([\s\S]*?)<\/a>/gi, (tag, before, href, after, content) => {
    const label = content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    let target = href;
    const service = href.match(/^\/web-design\/#(website-design|shopify-setup|storefront-redesign)$/)?.[1];
    if (service) target = `${PROJECT_FORM_PATH}?service=${service}`;
    if (href === '/web-design/#start' || (relative === 'web-design/index.html' && href === '#start')
      || /^(?:Start a project|Let[’']s (?:talk about your project|build your next chapter)|Tell us what you[’']re building)$/i.test(label)) target = PROJECT_FORM_PATH;
    if (/^Explore (?:all |the )?apps$/i.test(label)) target = '/apps/';
    if (/^Get in touch$/i.test(label)) target = 'mailto:support@attahirlabs.com';
    return `<a${before}${target}${after}>${content}</a>`;
  });
  if (relative === 'index.html') {
    const routes = {apps:'/apps/', 'web-design':'/web-design/', tools:'/tools/', guides:'/blog/'};
    html = html.replace(/<nav\b[^>]*data-menu\b[^>]*>[\s\S]*?<\/nav>/, nav => nav.replace(/href="#(apps|web-design|tools|guides)"/g, (_, id) => `href="${routes[id]}"`));
  }
  return html;
}
