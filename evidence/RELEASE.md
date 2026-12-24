# Nithly website release acceptance

Local review build, 24 December 2026. **Release blocked** pending owner review, hosted staging verification and legal approval. No deployment or production configuration changes.

## Page and search review

| Route | H1 | Title | Result |
| --- | --- | --- | --- |
| / | Turn customer interest into business opportunities. | Lead Capture Software for African Businesses \| Nithly | Local pass |
| /products | Make more of every customer enquiry. | Website Lead Capture Tools \| Nithly | Local pass |
| /products/forms | Turn interested visitors into leads. | Online Form Builder for Businesses \| Nithly | Local pass |
| /products/websites | Make your website a source of new business. | Website Form Integration \| Nithly | Local pass |
| /products/responses | Keep customer enquiries organised. | Form Submission Management \| Nithly | Local pass |
| /about | Built for African ambition. | About Nithly: Built for African Ambition | Local pass, illustration pending owner review |
| /contact | Let’s talk about your business. | Contact Nithly | Local Test key pass |
| /book-a-demo | See what Nithly can do for your business. | Book a Nithly Demo | Local Test key pass |
| /docs | Nithly documentation | Nithly Documentation | Local pass |
| /privacy | Privacy Policy | Privacy Policy · staging-2026-12 \| Nithly | Existing account policy draft. Website notice required |
| /terms | Terms of Service | Terms of Service · staging-2026-12 \| Nithly | Existing agreement draft. Approved terms required |

The build generates 14 HTML pages plus 404 and 500. The legal index, subprocessors, versioned documents and /dpa remain accessible. The three legal aliases redirect to the current versions. No /demo route existed. Verified local HTTP 404 and 500, one H1 per page, distinct titles and descriptions, canonical and social metadata, internal destinations and structured data parsing. The preview is deliberately excluded from indexing. [Share image](../public/share.png) is 1200 × 630.

## Local verification

- [Native API evidence](native.json) records redacted IDs from a disposable MongoDB replica set. The browser exercised both built pages and the actual form handler. Playwright forwarded same-origin requests to the handler in memory. The handler sent real requests to Nithly’s local forms host. A separate signed-in owner session read the response list and details in the expected workspace. Both forms returned HTTP 201, then replayed with HTTP 200 and the same receipt after the first response was dropped. Each stored exactly one accepted Test response. All 11 answers matched. No Test response reached the production environment, created a conversion or sent email.
- Separate local API calls with a Live key issued **inside the disposable E2E stack** verified one conversion and one Mailpit notification per form after replay, with no answers in the email. No external mail provider was used. The workspace owner was the default recipient of both local test forms. Hosted recipient assignments remain open.
- [Contact receipt](screenshots/contact-test-receipt.png) · [Demo receipt](screenshots/book-a-demo-test-receipt.png) · [Browser evidence](browser.json).
- Chromium 161.0.8219.4, 16 pages and error states across 320, 375, 390, 768, 1024, 1440 and 1920 CSS pixels. 112 checks, zero horizontal overflow or axe violations. Axe returned incomplete colour-contrast checks requiring manual review. Keyboard navigation, Escape, focus return, touch, back navigation, no-JS links, forced colours, reduced motion and 200% text enlargement passed. The 200% check used root font scaling, with browser zoom and screen-reader testing still required.
- [Desktop](screenshots/home-1440.png) · [Mobile](screenshots/home-390.png) · [Forced colours](screenshots/home-forced-colours.png) · [Normal motion](screenshots/home-motion-1440.png). All route captures at 390 and 1440 use reduced motion. The screenshots directory includes both legal drafts and error states.
- The local build used pnpm 12.26.0 and Node 26.11.0. The website uses the dashboard’s installed ESLint and Playwright/axe tooling for local checks. No dependency changes. The form mock transport is limited to isolated unit tests. The browser failure harness checks input preservation, duplicate-click suppression and same-key retries.

## Mobile lab

Chromium, 390 × 844, 2× device scale, 4× CPU slowdown, 150 ms latency, 200 kB/s downstream and 93.75 kB/s upstream. Three cold runs per page. Median LCP in milliseconds. The interaction column is the median of the longest observed menu-event duration per run. This is a local interaction sample, not field INP.

| Page | Before motion | With motion | Final lab | Final interaction | Final CLS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 1932 | 1832 | 1672 | 112 | 0 |
| Online forms | 1788 | 2156 | 1724 | 96 | 0 |
| Book a demo | 1472 | 1356 | 1416 | 120 | 0 |

[Baseline](baseline.json) · [Motion](motion.json) · [Final lab](performance.json). The first two runs used a shorter wait before tapping. The final run used 1.8 seconds. The lab includes concurrent local browser work. Two individual LCP readings exceeded 2.5 seconds (2804 ms, 2580 ms) and one earlier menu interaction reached 232 ms. Repeat on a physical phone and a protected deployment before accepting performance. The final lab transferred 1,684 bytes of JavaScript on the home and product pages and 4,092 bytes on the demo page. No field data was collected.

## Release checklist

- [x] Review all local routes, supplied logo variants, favicons, social image, motion and responsive layouts.
- [x] Check public claims against product routes. Use domain verification and collection eligibility. Installation detection remains planned.
- [x] Verify real local native forms, field mapping, retries, isolated notifications, conversion counts and redacted evidence.
- [ ] Approve the convergence artwork, tagline, Inter fallback, generated About illustration and synthetic dashboard visuals. Confirm the deployed product matches the captures.
- [ ] Confirm website canonical and dashboard origins, sign-in and signup readiness, demo handling and recipient routing. Current default CTA is Book a demo.
- [ ] Confirm protected preview access, distributed request limits for both POST routes and server-only key configuration. Check the deployed Forms API version and actual guide. Repeat both submissions on the protected preview with authorised synthetic data and compare receipts against the correct workspace and form.
- [ ] Approve the dated website privacy notice, terms, controller and contact details, collection purpose, retention and notices for both forms. Publish new versions and preserve the existing agreements and links. Review the subprocessor description for the server adapter.
- [ ] Test the deployed security headers, redirects, real 404 and error fallback, form closure, schema changes, recipient permissions, consent, rate limits, retry and notification behaviour. Confirm that no secrets or answers appear in logs or client assets.
- [ ] Complete manual contrast review, keyboard and screen-reader checks, browser zoom, physical-device testing, mobile performance and social previews. Verify site access controls. No analytics or nonessential tracking is enabled.
- [ ] Obtain explicit owner approval for release. Review index policy, sitemap and robots rules, verify the canonical host and submit the sitemap through Search Console only after authorised launch.

## Release and rollback

Record the approved artifact, public origins, legal versions and form mappings before release. Verify the two site routes and test receipts on the protected preview. Confirm the production keys and mappings independently through the owner’s secret manager. Check the HTTP response headers and links after publication. If routing or privacy controls fail, disable intake and restore the previous approved website artifact and corresponding configuration. Review receipts before retrying uncertain submissions. Keep historical legal versions accessible. No database reset or deletion is needed for a website rollback.
