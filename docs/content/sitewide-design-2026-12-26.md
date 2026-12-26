# Attahir Labs website release · December 26, 2026

## How a visitor moves through the site

The homepage opens on the night street. Follow the camera into the warehouse and down to a sweater tag. Change the size to see how a markdown can leave two other variants at full price. A visitor can skip the tour, go directly to the app directory or start a project. The only state shared with the product example is an optional fictional size (S, M or L). Ordinary links, text and direct actions must work without the transition.

The street uses the existing miniature loop. The interior combines the approved prototype’s photographic textures, modeled shelving, procedural knit, lighting, a tag and a camera in Three.js. The worker is a layered character with subtle movement. Avoid describing this as filmed merchant footage. Preserve the local runtime’s license and the existing rights notices. The initial artwork has AVIF and WebP sources. Camera software and video load on interaction. Test motion preferences, data saving, loss of WebGL, short screens, reverse scrolling, Back, keyboard controls and changes to viewport size.

The other sections use shorter transitions. The shared app identity, selected sweater or guide photo can move across a navigation in browsers that support it. The full guide library is linked in the HTML. Filters, steps, zoom, worksheet controls and example selectors enhance that content. Avoid adding a required loading screen.

## What to keep in sync

| Surface | Primary files and behavior |
| --- | --- |
| Site shell | `tools/cinematic-components.mjs`, `tools/search-metadata.mjs` and `assets/district/site.*` own the header, footer, resources, social cards, breadcrumbs and navigation. Keep the extensionless URLs for Contact, Privacy and Terms. Retain the permanent redirects and public privacy URL in `DEPLOY.md`. |
| Home and directory | `index.html`, `tools/navy-home-components.mjs`, `tools/sync-product-pages.mjs`, `assets/district/{home,camera,craft}.js` and route styles. Keep task names in the directory consistent with the example they open. |
| Public apps | `data/public-apps.json`, `data/*-details.inc`, `tools/product-examples.mjs` and `tools/stockclearance-page.mjs`. Check actual capabilities, listing handle, prices, what needs approval and what happens after uninstall. Keep offers in sync. |
| Upcoming apps | `tools/sync-vector-design.mjs` and the launch forms. Keep concepts labeled and collect an email only for the requested launch. Avoid publishing an install link or a software offer before the listing is public. |
| Services | `web-design/index.html`, `web-design/start/index.html`. Each service prefills an editable inquiry. Visitors must still send their own email draft or copy the brief. |
| Tools | `shipping/` is a planning estimate with stated assumptions. The stock example and six guide worksheets run in the browser. The separate accessibility checker has its own origin. |
| Guides | `data/guide-index.json`, the marked article and source regions in `blog/<slug>/index.html`, `data/blog-cta-contract.json`, `tools/blog-actions.mjs` and `tools/guide-worksheets.mjs`. See `BLOG_STYLE.md`. |
| Indexing and measurement | Update `sitemap.xml` when the public inventory or substantial content changes. Preserve separate consent and QA controls. A click to Shopify is an outbound action. Only a confirmed installation establishes an install. |

## App claims reviewed for this release

- [StockClearance](https://apps.shopify.com/stockclearance) opens with a single-variant preview, then scheduled and automatic examples. The free inventory plan covers scanning. Check in-app eligibility and billing for writes. An approved automatic program can make subsequent eligible changes.
- [ShelfLife](https://apps.shopify.com/shelflife) follows a lot from receiving to the next eligible pick at a location. Keep alerts optional. Recall decisions belong to the merchant.
- [TariffShield](https://apps.shopify.com/tariffshield) compares user-supplied quotes and margins. Distinguish planning from the supported U.S. quartz review. A quote example does not calculate the current tariff.
- [StoreChronicle](https://apps.shopify.com/storechangelog) compares available history with the current value and previews a supported restoration. Leave attribution unknown if the source cannot establish who made the change.
- AccessShield and WarrantyTracker are still in preparation. Recheck their status before enabling any store link.

## Duty data remains paused

The public calculator’s prior review window ended October 8, 2026. Leave `data-tariff-authority-state="review-required"`, the inactive form and all existing evidence checks in place until the reviewed source, effective coverage, approval and validity window have passed the separate tariff release process. Never infer an amount from missing facts. The current journey offers a printable brief and the archived data page identifies older material. The archived one-off tariff generation scripts write older layouts and are outside the normal website build.

## Regenerate and test from the repository root

Use Node 22. Review the source edits before regenerating and review the output again afterwards.

```sh
node tools/sync-blog-cta-contract.mjs --write
node tools/sync-vector-design.mjs
node tools/sync-product-pages.mjs
node tools/sync-measurement.mjs --write
node tools/build-static.mjs
node tools/sync-blog-cta-contract.mjs
node tools/sync-vector-design.mjs --check
node tools/sync-product-pages.mjs --check
node tools/sync-measurement.mjs --check
node tests/run-all-tests.js
git diff --check
```

With Playwright and its Chromium and WebKit browsers available to Node, `node tests/preview.mjs --check` starts a loopback-only server, runs the browser suites against the built files and closes the server. The suites block external traffic and stub signup submissions. An installed Chrome executable can be selected with `CHROME_PATH`. Use `node tests/preview.mjs` for a local visual review. The default port is 8891. The preview supports media seeking and redirects. It does not run Cloudflare Functions. For the separate local D1 test, install the pinned development dependencies with `npm ci --prefix .github/cloudflare-pages --ignore-scripts` and run `node .github/signups/verify.mjs`. The release workflow repeats this check.

Check both small and large screens, focus order, form validation, video captions, sample arithmetic, back navigation, media failure and signs of visual clipping. Use the [Google guidance on AI search](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) and [article markup](https://developers.google.com/search/docs/appearance/structured-data/article) as references. Keep citations adjacent to the topic, article dates honest and answers visible. Validate new pages against the canonical inventory, sitemap, product references and representative source links. A passing lab run or successful search notification does not establish rankings or visibility in generated answers.

Release through the protected main branch and the documented Cloudflare workflow. Verify the exact deployment identity and production responses. Do not submit real inquiries, signups or merchant actions for QA.
