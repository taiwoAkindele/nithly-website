# Nithly website

The public site uses React 19, strict TypeScript and Vite. React renders each page at build time. The browser loads a small navigation and motion script, with a separate module on the two enquiry pages. Analytics is Nithly Analytics, installed the way any business installs it: the tracking code from the website's Analytics panel, our own consent banner, and the visit reference sent with the forms. It sets no cookies and collects nothing until a visitor accepts. Current legal documents are **drafts for staging**. See the [release checklist](evidence/RELEASE.md) before publishing.

## Local development

Use Node 24 or later and pnpm 12.26.0. The website build is independent of the dashboard and server repositories.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm test
pnpm preview --host 127.0.0.1 --port 4193 --strictPort
```

The build type-checks, builds the browser bundle, renders the React route registry and writes the static site to `dist/`. The local preview uses the same security headers and shows the unavailable state for unconfigured forms. Run `pnpm test` after a build. The local browser tests use Playwright and axe already installed in the sibling `nithly-web` repository. With the preview running, use `pnpm test:browser` and `pnpm test:lab`. Set `NITHLY_BROWSER_PATH` to an installed Chromium executable if Playwright cannot find its browser.

## Site structure

- `src/app.tsx` defines the pages and copy for metadata. `src/render.tsx` renders HTML and structured data. `scripts/prerender.mjs` generates the site, validates the legal redirects and checks the indexing policy.
- `src/pages/`, `src/components/`, `src/nithly.css`, `src/styles.css` and `src/motion.css` contain page content, navigation, brand tokens and responsive styles.
- `src/forms/` contains the website fields, validation and browser states. `api/forms/[kind].js` is the Vercel server function. `server/handler.ts` validates configuration and requests, forwards only mapped answers and checks the receipt. A static file host alone cannot run this adapter. [Vercel Node runtime](https://vercel.com/docs/functions/runtimes/node-js)
- `public/product/` contains screenshots of the current dashboard built from the local source, with synthetic example data. `public/fonts/` contains Inter and its SIL licence. The display stack uses the supplied Manrope, Inter and system fallback order.
- `public/studio.webp` is a generated editorial illustration. [Asset notes](evidence/ASSETS.md) and [test evidence](evidence/RELEASE.md) accompany the build.

## Configuration

Use the variable names in [.env.example](.env.example). Set public variables per deployment. Store private values in the server runtime’s secret configuration. Keep API keys out of browser variables, documentation, test reports and logs.

| Variable | Meaning |
| --- | --- |
| VITE_SITE_ORIGIN | Exact HTTPS site origin. Local default http://localhost:5173. |
| VITE_DASHBOARD_ORIGIN | Dashboard origin for /sign-in and /sign-up. Local default https://app.staging.nithly.com. |
| VITE_SIGNUP_ENABLED | Set true only after verifying self-service signup. Defaults to Book a demo. |
| VITE_INDEX_PUBLIC | Defaults to false. Indexing requires approved content, a production build and matching host headers. |
| VITE_NITHLY_TRACKING_CODE | Optional. This deployment's tracking code, pasted unchanged from its website's Analytics panel in Nithly. Empty means no analytics and no consent banner. Use the code from the same environment as the form keys: the test tracking code with Test keys. The build refuses a code whose host isn't NITHLY_FORMS_API_ORIGIN, or that vercel.json's security policy doesn't allow. |
| NITHLY_FORMS_API_ORIGIN | Exact HTTPS public Forms origin from the published guides. Staging uses https://forms.staging.nithly.com. |
| NITHLY_LIVE_SITE_ORIGIN, NITHLY_LIVE_FORMS_ORIGIN | Approved production origin pair. Used to reject cross-environment configuration. |
| NITHLY_RATE_LIMIT_READY | Set true only after applying distributed rate limits to both POST routes at the host. The application also checks a honeypot, the origin and the request size. |
| NITHLY_CONTACT_FORM_ID, NITHLY_DEMO_FORM_ID | Distinct public form IDs from the published submission endpoints for Contact and Book a demo. |
| NITHLY_WEBSITE_API_KEY | One server-only key for the website that owns both forms. Use a Test key for staging and a Live key only after release approval. Withhold the key to disable both forms. |

## Connecting the forms

Use Test keys and synthetic data on a protected staging site. Test keys work on Vercel Preview and Production deployments when both the site and Forms API origins differ from their approved production counterparts. Live keys require release approval, a Vercel Production deployment and the approved production origin pair. The website checks the key prefixes for the form status. The Forms API authenticates each key and determines the submission environment.

In the authorised workspace, create and publish two dedicated forms on the same website. Confirm collection readiness and retention, the designated email question, notification recipients and the published version. The website adapter expects no marketing consent question. In Share → Use your own server, check the exact endpoint, published field keys and option IDs. Check the published text limits in Build with no unpublished edits.

| Website field | Contact | Demo | Nithly type and limit |
| --- | --- | --- | --- |
| name | Full name, required | Full name, required | short_text, 120 |
| email | Email address, required | Work email, required | email, 254 |
| company | Company name, optional | Company name, required | short_text, 150 |
| topic | Topic, optional | — | single_choice, Product enquiry, Support, Partnership, Other |
| message | Message, required | — | long_text, 5000 |
| website | — | Website, optional | short_text, 500, with HTTP(S) URL validation |
| phone | — | Phone number, optional | phone, 40 |
| goal | — | What would you like to achieve?, optional | long_text, 5000 |

In Share → Use your own server, copy the ID between `/forms/` and `/submissions` in each endpoint. Both forms must belong to the website that issued the key. The website sends the published labels in lowercase, replacing each run of whitespace with one underscore. For example, `Work email` becomes `work_email`, `Product enquiry` becomes `product_enquiry` and `What would you like to achieve?` becomes `what_would_you_like_to_achieve?`. Keep the published labels and option labels in sync with the website. The local availability check validates configuration, and the Forms API checks the published fields on submission. Deploy the API with label-key support before deploying this website.

The website sends JSON to its own `/api/forms/contact` and `/api/forms/book-a-demo`. The server sends a Bearer-authenticated request to `/api/v1/public/integrations/forms/{publicId}/submissions` on the public host without an Origin or dashboard cookie. A 201 receipt or a 200 replay with the required header and valid receipt is necessary for success. Retries within the page reuse the same key and payload for up to seven days. After a reload, verify the earlier request in Nithly before retrying. No answers or tokens go into browser storage.

## Isolated native tests

The test uses only the disposable e2e services, with a dedicated project name, in-memory MongoDB and local Mailpit. It uses the existing local E2E image with current source mounted read-only. Confirm that ports 3100 and 8026 are free and that the project belongs exclusively to this test. From `nithly-server`, start the test services using the existing image.

```sh
docker compose -p nithly-website-check-24 --env-file .env.example --profile e2e -f compose.yaml -f ../nithly-website/tests/compose.yaml up --no-build --pull never --detach --wait api-e2e mongo-e2e mongo-e2e-init mailpit-e2e
```

With the local website preview running on port 4193, run `pnpm test:native` from `nithly-website`. It checks the disposable database and seeds only when empty. It publishes fresh synthetic forms, obtains a Test key, runs both pages, drops the first reply after storage, retries and reads the stored responses through an authenticated owner session. A separate local-only notification check uses the isolated server’s production environment and Mailpit. All keys and session data stay in test process memory. The evidence file contains only redacted IDs and outcomes. Stopping the disposable stack clears its in-memory test data.

## Legal versions and deployment

Versioned agreements stay at their original addresses under `/legal/`. For each approved revision, add a new document component and update `src/legal/documents.ts`, the aliases in `vercel.json` and the matching agreement URLs in the server’s approved environment. Preserve earlier versions. Review the website enquiry notice separately from the account privacy policy. Keep `src/forms/approval.ts` in draft mode until the reviewed website notices and terms are in place. Test mode can run independently on a protected preview.

The current deployment configuration keeps all pages out of search results. Verify preview access protection independently of robots directives. For an authorised release, review the host header policy and canonical origins together. The prerender script rejects public indexing if the host still sends a global noindex header. The complete release and rollback steps are in the [acceptance checklist](evidence/RELEASE.md).

## Analytics

Nithly's website integrates analytics through the same public mechanisms as any customer ([analytics API](../nithly-server/docs/api/analytics.md)):

1. **Tracking code:** each deployment's own website in Nithly gives its code under Website → Analytics. Set it once per Vercel environment as `VITE_NITHLY_TRACKING_CODE`. Staging and production are separate websites with separate tracking IDs, so no code is swapped at release.
2. **Consent:** our own banner (`src/consent.ts`) tells the tracker the visitor's choice with `nithly('consent', …)` on every page, and again from Privacy choices in the footer. The choice is kept in `localStorage['nithly-site:analytics']` as a preference. Global Privacy Control counts as a refusal.
3. **Forms:** when a form is sent, the page reads `nithly('session')` without waiting and sends it as `attribution.session`. The server function forwards only a well-formed reference to the Forms API and drops anything else. Forms work the same without analytics, consent or the tracker.
4. **Security policy:** `vercel.json` allows the two Nithly forms hosts in `script-src` and `connect-src`, and nothing else.
