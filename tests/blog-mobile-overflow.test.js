const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const {guides}=JSON.parse(read('data/guide-index.json'));
const {articles}=JSON.parse(read('data/blog-cta-contract.json'));
assert.equal(Object.keys(articles).length,73);
assert.deepEqual(Object.keys(guides).sort(),Object.keys(articles).sort());
const css=read('assets/district/article.css');
let tables=0;
for(const slug of Object.keys(articles)){
  const html=read('blog/'+slug+'/index.html');
  for(const sheet of ['blog/blog-cta','assets/district/article','assets/district/reading']){
    assert.ok(html.includes(`href="/${sheet}.css?v=`),slug+' missing '+sheet);
  }
  const wrappers=html.match(/<div class="table-scroll" role="region" aria-label="[^"]+" tabindex="0">\s*<table\b/g)||[];
  assert.equal(wrappers.length,(html.match(/<table\b/g)||[]).length,slug+' has a table without a labeled scrolling region');
  tables+=wrappers.length;
  assert.doesNotMatch(html,/<(?:td|table|th) [^>]*(?:width|style)=/);
}
assert.ok(tables>40);
assert.match(css,/\.post-content \.table-scroll\s*\{[^}]*max-width:\s*100%;[^}]*overflow-x:\s*auto;/);
assert.match(css,/\.guide-page\s*\{[^}]*overflow-wrap:\s*anywhere/);
assert.match(read('blog/blog-cta.css'),/\.post-content li\s*\{[^}]*overflow-wrap:\s*anywhere/);
assert.match(css,/\.post-content pre\s*\{[^}]*max-width:\s*100%;[^}]*overflow:\s*auto;/);
console.log('Verified responsive guide layout and '+tables+' labeled table regions');
