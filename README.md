# nithly-website

Nithly's public website: a short home page and the legal documents workspace owners accept before their forms take real responses. It is a small single-page app built with Vite, React and TypeScript. It has no router library, no cookies, no analytics and no third-party scripts. The colours and logos are the dashboard's own (`nithly-web/src/styles/tokens.css`, `nithly-web/src/assets/brand/`).

**Status: drafts for staging.** Every document is a draft, not in force and not legal advice. Each page says so in a banner, and points still open are marked **[to decide]**. The open decisions are listed in `nithly-server/docs/legal-responsibilities.md`. The site is hidden from search engines by `public/robots.txt`, a `noindex` header and a `noindex` meta tag.

## Working on it

Node.js 24 and pnpm, as in the other repositories.

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # type-checks, then writes the site to dist/
pnpm preview    # serves dist/
```

## Pages

| Address                      | What                                                                         |
| ---------------------------- | ---------------------------------------------------------------------------- |
| `/`                          | Home                                                                         |
| `/legal/`                    | The documents and their current versions                                     |
| `/legal/terms/<version>/`    | Terms of Service                                                             |
| `/legal/dpa/<version>/`      | Data Processing Agreement, with the processing details and security measures |
| `/legal/privacy/<version>/`  | Nithly's Privacy Policy, for account holders                                 |
| `/legal/subprocessors/`      | The subprocessor list, kept current                                          |
| `/terms`, `/dpa`, `/privacy` | Lead to the current version of each document                                 |

## How it fits together

```
index.html                 the one HTML page
public/                    copied as is: logos, favicon, robots.txt
src/main.tsx               starts the app
src/app.tsx                which page each address shows, and the short addresses
src/router.tsx             a small router on the History API, and <Link>
src/site.ts                the dashboard's address, and whether the site is a draft
src/components/            the page layout, the legal document layout, page headings
src/pages/                 home, the legal index, subprocessors, not found
src/legal/documents.ts     every document and its versions
src/legal/<kind>-<version>.tsx   the text of one version of one document
src/styles.css             all the styles
```

Vercel sends every address that isn't a file to `index.html` (`vercel.json`), and the app picks the page. Links between pages change the page without reloading it, then move focus to the new page's heading so screen readers announce it.

## Publishing a new version of a document

A version never changes once someone may have accepted it. A change is a new version.

1. Copy the current version's file, for example `src/legal/terms-staging-2026-12.tsx` to `src/legal/terms-2027-01.tsx`, and rename the component inside it.
2. In `src/legal/documents.ts`, add it to that document's `versions` and set `current` to it. Keep the old versions listed so their addresses keep working.
3. Update links between documents that should point to the new version. They name a version on purpose.
4. Set the server's agreement variables to the new version (below).

## Deploying (Vercel)

1. Vercel: Add New → Project → import this repository. `vercel.json` sets the framework (Vite), `pnpm build` and the `dist` output.
2. Domain: add `staging.nithly.com`. In Cloudflare, add the CNAME Vercel shows, as **DNS only**.
3. Deployment Protection: turn Vercel Authentication off for this project, or owners can't open the links from the dashboard.
4. On the staging API service in Render, set:

   | Variable             | Value                                                     |
   | -------------------- | --------------------------------------------------------- |
   | `TERMS_VERSION`      | `staging-2026-12`                                         |
   | `TERMS_URL`          | `https://staging.nithly.com/legal/terms/staging-2026-12/` |
   | `DPA_VERSION`        | `staging-2026-12`                                         |
   | `DPA_URL`            | `https://staging.nithly.com/legal/dpa/staging-2026-12/`   |
   | `AGREEMENTS_SUMMARY` | `Draft agreements for staging tests only.`                |

## Before production

- Have the documents written or approved with legal advice, and fill in every **[to decide]**.
- Publish them as a new version, for example `2027-01`, and set `draft` to `false` in `src/site.ts` to remove the banners.
- Set `dashboardOrigin` in `src/site.ts` to `https://app.nithly.com`.
- Remove the `noindex` meta tag from `index.html`, the `X-Robots-Tag` header from `vercel.json`, and the `Disallow` from `public/robots.txt`. Serve the site on `nithly.com`.
- Set the production server's agreement variables to the new version's addresses.

## Security headers

`vercel.json` sets a strict Content Security Policy: `default-src 'none'`, with scripts, styles and images from the site itself only. Inline scripts and inline styles are refused, so don't use `style={...}` or `dangerouslySetInnerHTML`. Put styles in `src/styles.css`.

Addresses that aren't a page show the "Page not found" view, but Vercel answers them with status 200, because the app decides which page exists. The site isn't indexed while it is a draft, so this doesn't matter yet.
