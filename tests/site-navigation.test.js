const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const siteVersion = require('node:crypto').createHash('sha256').update(read('assets/district/site.js')).digest('hex').slice(0, 12);
const pages = execFileSync(process.execPath, ['tools/build-static.mjs','--list'], {cwd: root, encoding:'utf8'})
  .split('\n').filter(file => file.endsWith('.html'));
const products = ['stockclearance','shelflife','tariffshield','storechronicle','accessshield','warrantytracker'];
const tools = ['/duty/', '/shipping/', '/tools/access-checker/', '/apps/stockclearance/#calculator'];
const primary = [['Apps','/apps/'],['Free tools','/tools/'],['Web design','/web-design/'],['Guides','/blog/']];
let count = 0;
for(const page of pages) {
  const html = read(page);
  if (/<meta\b[^>]*http-equiv="refresh"/i.test(html)) {
    assert.ok(html.match(/<meta name="robots" content="[^"]*noindex/i), page);
    continue;
  }
  count++;
  const nav = html.match(/<header class="al-header"[\s\S]*?<\/header>/)?.[0] || '';
  const foot = html.match(/<footer class="al-footer"[\s\S]*?<\/footer>/)?.[0] || '';
  assert.ok(nav.includes('class="al-brand" href="/" aria-label="AttahirLabs home"'), page);
  assert.ok(nav.includes('data-menu-toggle aria-expanded="false" aria-controls="site-menu"'), page);
  assert.ok(nav.includes('id="site-menu" data-menu aria-label="Main navigation"'), page);
  assert.equal((html.match(/id="site-menu"/g)||[]).length, 1, page);
  assert.ok(html.includes('class="skip-link" href="#main"') && html.includes('id="main"'), page);
  for (const [label,route] of primary){
    assert.ok(new RegExp(`href="${route}"[^>]*>${label}<`).test(nav), `${page} must link to ${route}`);
    if (page === route.slice(1)+'index.html') assert.ok(nav.includes(`href="${route}" aria-current="page"`), page);
    assert.ok(foot.includes(`href="${route}"`), page);
  }
  const project=page==='web-design/start/index.html'?'href="/contact">Contact':'href="/web-design/start/">Start a project';
  assert.ok(nav.includes(project), `${page} project inquiry or contact`);
  for(const route of ['/contact','/privacy','/terms','/web-design/start/']) assert.ok(foot.includes(`href="${route}`),page);
  assert.doesNotMatch(nav, />Home<\/a>|Install |href="(?:#|https?:|\/contact\.html)/,page);
  if (page!=='index.html') {
    for(const [key,links] of [['apps',products.map(s=>'/apps/'+s+'/')],['tools',tools]]) {
      assert.ok(nav.includes(`aria-expanded="false" aria-controls="${key}-links"`),page);
      const body = nav.match(new RegExp(`id="${key}-links">([\\s\\S]*?)</div>`))?.[1]||'';
      assert.deepEqual([...body.matchAll(/<a href="([^"]+)"/g)].map(a=>a[1]).sort(), [...links].sort(), page);
    }
    assert.ok(nav.includes('U.S. quartz · Estimates paused'),page);
  } else {
    for (const link of [...tools,...products.map(s=>'/apps/'+s+'/')]) assert.ok(html.includes(`href="${link}"`),page);
  }
  assert.ok(/href="\/assets\/district\/site\.css\?v=[0-9a-f]{12}"/.test(html), page);
  assert.ok(html.includes(`src="/assets/district/site.js?v=${siteVersion}"`), page);
  assert.ok(!html.includes('href="/site-nav.css'),page);
}
assert.ok(count>=95);
const js = read('assets/district/site.js');
for(const signal of ['ArrowDown','Escape','focusout','pointerleave','pageshow','prefers-reduced-motion']) assert.ok(js.includes(signal));
assert.match(read('assets/district/site.css'),/\.al-disclosure\[aria-expanded=(?:true|"true"|'true')\] \+ div/);
assert.ok(read('duty/index.html').includes('href="/duty/rates/"'));
console.log(`Verified shared navigation on ${count} published pages, including tools and articles`);
