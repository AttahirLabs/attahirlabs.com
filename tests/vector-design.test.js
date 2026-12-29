const assert=require('node:assert/strict');
const fs=require('node:fs');
const {spawnSync}=require('node:child_process');
const sync=spawnSync(process.execPath,['tools/sync-vector-design.mjs','--check'],{encoding:'utf8'});
assert.equal(sync.status,0,sync.stdout+sync.stderr);
const products=['stockclearance','tariffshield','shelflife','accessshield','storechronicle','warrantytracker'];
for(const slug of products){
 const html=fs.readFileSync(`apps/${slug}/index.html`,'utf8');
 assert.equal((html.match(/<h1\b/g)||[]).length,1);
 assert.ok(html.includes('class="al-brand"') && html.includes('id="site-menu"') && html.includes('data-view="product"'));
 assert.ok(html.includes('data-demo'));
 const expectedSteps = {stockclearance: 3, shelflife: 4, storechronicle: 2, tariffshield: 2, accessshield: 3, warrantytracker: 3}[slug];
 const stepButtons = [...html.matchAll(/data-step="(\d+)"[^>]*aria-controls="([^"]+)"/g)];
 assert.equal(stepButtons.length, expectedSteps, `${slug}: expected workflow steps`);
 stepButtons.forEach(([, step, panel], index) => {
  assert.equal(Number(step), index);
  assert.equal(panel, `demo-panel-${index}`);
  assert.ok(html.includes(`id="${panel}"`), `${slug}: missing workflow panel`);
 });
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length,`${slug}: duplicate IDs`);
 for(const m of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(m[1]),`${slug}: missing anchor ${m[1]}`);
 for(const m of html.matchAll(/(?:src|href)="(\/assets\/[^"?]+)(?:\?[^"]*)?"/g))assert.ok(fs.existsSync('.'+m[1]),`${slug}: missing asset ${m[1]}`);
 assert.ok(html.indexOf('/assets/district/product.css')>html.indexOf('/assets/district/site.css')&&html.includes('/assets/district/site.css'),'theme overrides load last');
}
for (const [slug, evidence] of [
 ['accessshield', ['&lt;label for=&quot;contact-email&quot;&gt;', 'screen reader']],
 ['warrantytracker', ['Order 1042', 'January 11, 2027', 'Awaiting photo']]
]) {
 const page = fs.readFileSync(`apps/${slug}/index.html`, 'utf8');
 const example = page.match(/<section class="walkthrough"[\s\S]+?<\/section>/)[0];
 for (const text of evidence) assert.ok(example.includes(text), `${slug}: missing worked example detail ${text}`);
 assert.equal((page.match(/href="#notify"/g) || []).length, 1, `${slug}: one shortcut to the launch form`);
 assert.match(page.slice(page.indexOf(example) + example.length), /^\s*<section id="notify"/, `${slug}: show the form immediately after the example`);
 const signup = page.match(/<section id="notify"[\s\S]+?<\/section>/)[0];
 assert.ok(signup.includes(`name="app" value="${slug}"`), `${slug}: the form must name the correct app`);
}
const privacy=fs.readFileSync('privacy.html','utf8');
for(const text of ['App measurement:', 'off by default', 'independent deletion log', 'The current Free plan has no automatic age-based expiry', 'up to 120 days']) assert.ok(privacy.includes(text),`Preserve live StoreChronicle disclosure: ${text}`);
const content=fs.readFileSync('data/storechronicle-details.inc','utf8');
for(const text of ['not a whole-store backup','up to 120 days','Free includes all available supported features','no automatic age-based expiry while installed'])assert.ok(content.includes(text));
assert.doesNotMatch(content,/\b(?:Standard|Pro)\b|seven-day read-only|\$9|\$19/);
console.log('District product pages: generator consistency, distinct product navigation, asset and anchor integrity, newer live disclosures preserved');
