const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'data', 'tariff-content-claims.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const blogIndex = fs.readFileSync(path.join(root, 'blog', 'index.html'), 'utf8');
const asOf = new Date(process.env.TARIFF_CI_AS_OF || manifest.asOf);
const universalWarning =
  'No universal current U.S. tariff rate is available from country of origin alone.';

function count(haystack, needle) {
  return haystack.split(needle).length - 1;
}

function fileForPath(publicPath) {
  if (publicPath === '/blog/') return path.join(root, 'blog', 'index.html');
  if (publicPath === '/duty/') return path.join(root, 'duty', 'index.html');
  if (publicPath === '/duty/rates/') {
    return path.join(root, 'duty', 'rates', 'index.html');
  }
  return path.join(root, publicPath.replace(/^\/|\/$/g, ''), 'index.html');
}

assert.equal(manifest.schemaVersion, 1);
assert.ok(Number.isFinite(asOf.getTime()), 'TARIFF_CI_AS_OF must be an instant');
assert.ok(
  asOf < new Date(manifest.reviewAfter),
  'authority graph is past reviewAfter and must fail closed',
);
assert.equal(manifest.pages.length, 24);

const paths = new Set();
const canonicals = new Set();
const eventCanonicalIds = new Set();
const registryIds = new Set(Object.keys(manifest.authorityRegistry));

for (const page of manifest.pages) {
  assert.equal(page.schemaVersion, 1);
  assert.equal(page.publicationStatus, 'published');
  if (page.path === '/duty/') {
    assert.equal(page.authorityState, 'review_required_expired_rev20');
    assert.equal(page.verifiedThrough, '2026-10-01T13:05:00Z');
    assert.equal(page.reviewAfter, '2026-10-08T13:05:00Z');
    assert.equal(page.inputContract, 'us-qsp-ordinary-general-rev20/v3');
    assert.equal(page.scheduleRevision, '2026HTSRev20');
    assert.equal(page.rulesetVersion, "2026.10.01+release4.5");
    assert.equal(page.rulesetPayloadHash, "1a83e4cc04e4ff5b42a87e8db3e0493277ac4f684dc89b0041dc579dae0c5feb");
    assert.equal(page.releaseRecordHash, "fe51ed4b906c37c768f8fe560a5efd267b1126852acc6a67cb49c78b9ae5ed77");
    assert.equal(page.coverageSliceId, "slice:release4:exact-qsp-rev20-ordinary-general");
    assert.deepEqual(page.supportedHts, ['6810990020', '6810990040', '7020006000']);
    assert.equal(page.declarationVerification, 'unverified_caller_assumptions');
    assert.equal(page.failClosedWording, 'Unsupported or incomplete cases remain number-free.');
  } else {
    assert.equal(page.verifiedThrough, manifest.asOf);
    assert.equal(page.reviewAfter, manifest.reviewAfter);
    assert.equal(page.failClosedWording, universalWarning);
  }
  assert.ok(!paths.has(page.path), `duplicate public path ${page.path}`);
  assert.ok(!canonicals.has(page.canonicalUrl), `duplicate canonical ${page.canonicalUrl}`);
  paths.add(page.path);
  canonicals.add(page.canonicalUrl);

  const file = fileForPath(page.path);
  assert.ok(fs.existsSync(file), `missing published page ${page.path}`);
  const html = fs.readFileSync(file, 'utf8');
  const expectedState = 'data-tariff-authority-state="review-required"';
  if (page.path === '/duty/') {
    assert.match(html, /<template id="expired-duty-contract">[\s\S]*?id="calcBtn"[\s\S]*?<\/template>/);
    const active = html.replace(/<template\b[\s\S]*?<\/template>/g, '');
    assert.match(active, /Estimates unavailable/);
    assert.match(active, /approved data expired on October 8, 2026/);
    assert.doesNotMatch(active, /release-4-active|id="(?:calcBtn|resultNumbers|customsValue|hts)"|src="\/duty\/|\/api\/authority-duty|\bfetch\(/, 'expired authority must never accept inputs or request a quote');
    assert.equal(page.pendingAuthority.binding, null);
    assert.equal(page.pendingAuthority.state, 'not_approved');
  }
  assert.ok(html.includes(expectedState), `${page.path} lacks expected authority state`);
  if (page.path === '/duty/') {
    assert.ok(
      sitemap.includes(`<loc>${page.canonicalUrl}</loc>\n    <lastmod>${page.modifiedDate}</lastmod>`),
      `${page.path} sitemap lastmod differs from the authority manifest`,
    );
  }
  assert.ok(html.includes(page.failClosedWording), `${page.path} lacks authority warning`);
  assert.ok(
    html.includes(page.canonicalUrl),
    `${page.path} does not expose its canonical URL`,
  );
  assert.equal(
    [...html.matchAll(/<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>/gi)].length,
    1,
    `${page.path} must expose exactly one canonical link`,
  );

  if (page.contentRole === 'event_canonical') {
    const visibleTitles = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
    assert.equal(visibleTitles.length, 1, `${page.path} must have one visible primary title`);
    assert.equal(
      visibleTitles[0][1], page.title,
      `${page.path} visible title differs from manifest`,
    );
    assert.ok(
      html.includes(`<title>${page.title} | Attahir Labs</title>`),
      `${page.path} document title differs from manifest`,
    );
    assert.equal(
      count(blogIndex, `href="${page.path}"`),
      1,
      `${page.path} must appear exactly once in the blog index`,
    );
    assert.equal(
      count(sitemap, `<loc>${page.canonicalUrl}</loc>`),
      1,
      `${page.path} must appear exactly once in the sitemap`,
    );
    for (const eventId of page.eventIds) {
      assert.ok(
        !eventCanonicalIds.has(eventId),
        `event ${eventId} has duplicate canonical pages`,
      );
      eventCanonicalIds.add(eventId);
    }
  }

  for (const authorityId of page.authorityIds) {
    assert.ok(registryIds.has(authorityId), `${page.path} has unknown authority ${authorityId}`);
  }
  // Every numeric claim in the expired manifest must stay within the closed historic note.
  const archive = html.match(/<details id="(?:july|august)-2026-archive">[\s\S]*?<\/details>/)?.[0];
  if (page.numericClaims.length) {
    assert.ok(archive?.includes('Historical source note'), page.path + ' figures belong in a historical source note');
    assert.equal(count(archive, 'data-tariff-claim-id='),page.numericClaims.length);
    assert.doesNotMatch(html.replace(archive, '').replace(/href="[^"]*"/g,''), /data-tariff-claim-id=|\d(?:\.\d+)?%/, 'expired percentages must stay out of current copy and metadata');
  }
  for (const claim of page.numericClaims) {
    assert.match(claim.claimId, /^[a-z0-9][a-z0-9-]+$/);
    assert.equal(claim.status, 'historical_review', claim.claimId + ' must remain historical');
    assert.equal(count(archive, `<span data-tariff-claim-id="${claim.claimId}">${claim.value}%</span>`),1,
      claim.claimId + ' must be visibly and uniquely bound to the dated value');
  }

  if (page.calculatorSupport) {
    assert.ok(
      [
        'unavailable_pending_review',
        'unsupported_non_ad_valorem',
      ].includes(page.calculatorSupport),
      `${page.path} has an unknown calculator support state`,
    );
    {
      const ctaBlock = html.match(/<aside\b[^>]*data-(?:app|resource)-cta=[\s\S]*?<\/aside>/)?.[0];
      assert.ok(ctaBlock, page.path + ' needs a reviewed action');
      assert.ok(
        !ctaBlock.includes('href="/duty/"'),
        `${page.path} CTA must not link unsupported tariff coverage to /duty/`,
      );
    }
    for (const overclaim of [
      /flag exposed products/i,
      /review queue for tariff/i,
      /find exposed SKUs/i,
      /keep affected inventory in review/i,
    ]) {
      assert.ok(
        !overclaim.test(html),
        `${page.path} overstates contained catalog or inventory automation`,
      );
    }
  }
}

const stalePatterns = [
  /These rates are proposed, not in force\./i,
  /current(?:ly active)? 10% Section 122/i,
  /current Section 122 baseline/i,
  /temporary 10% Section 122 surcharge/i,
  /Section 122 \(10%\)/i,
  /17\.5[–-]35%/i,
  /60% and 85%/i,
  /stack on top of everything else/i,
  /updated weekly from government sources/i,
];

for (const page of manifest.pages) {
  const html = fs.readFileSync(fileForPath(page.path), 'utf8');
  for (const pattern of stalePatterns) {
    assert.ok(!pattern.test(html), `${page.path} still matches stale claim ${pattern}`);
  }
}

for (const slug of [
  'us-brazil-section-301-tariff-2026',
  'us-section-338-canada-tariffs-2026',
  'proposed-section-301-forced-labor-tariffs-2026',
]) {
  const canonical = `https://attahirlabs.com/blog/${slug}/`;
  const urlBlockPattern = new RegExp(
    `<url>\\s*<loc>${canonical}</loc>\\s*<lastmod>([^<]+)</lastmod>[\\s\\S]*?</url>`,
  );
  const match = sitemap.match(urlBlockPattern);
  assert.ok(match, `${slug} is missing from the sitemap`);
  assert.equal(
    match[1],
    manifest.pages.find((page) => page.canonicalUrl === canonical).modifiedDate,
    `${slug} has a stale sitemap lastmod`,
  );
  assert.ok(blogIndex.includes(`/blog/${slug}/`), `${slug} is missing from discovery`);
}

assert.ok(
  !paths.has('/blog/final-section-301-forced-labor-tariffs-2026/'),
  'forced-labor final action must retain the existing canonical slug',
);

console.log(
  `tariff content authority graph verified: ${manifest.pages.length} pages, ` +
    `${eventCanonicalIds.size} canonical event identities`,
);
