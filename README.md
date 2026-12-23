# nithly-website

Nithly's public website: a short home page and the legal documents workspace owners accept before their forms take real responses. It is plain HTML and CSS, with no build step, no dependencies, no scripts, no cookies and no analytics. The colours and logos are the dashboard's own (`nithly-web/src/styles/tokens.css`, `nithly-web/src/assets/brand/`).

**Status: drafts for staging.** Every document is a draft, not in force and not legal advice. Each page says so in a banner, and points still open are marked **[to decide]**. The open decisions are listed in `nithly-server/docs/legal-responsibilities.md`. The site is hidden from search engines by `robots.txt`, a `noindex` header and a `noindex` meta tag.

## Pages

| Address                           | What                                                                   |
| --------------------------------- | ---------------------------------------------------------------------- |
| `/`                               | Home                                                                   |
| `/legal/`                         | The documents and their current versions                               |
| `/legal/terms/<version>/`         | Terms of Service                                                       |
| `/legal/dpa/<version>/`           | Data Processing Agreement, with the processing details and security measures |
| `/legal/privacy/<version>/`       | Nithly's Privacy Policy, for account holders                           |
| `/legal/subprocessors/`           | The subprocessor list, kept current                                    |
| `/terms`, `/dpa`, `/privacy`      | Temporary redirects to the current versions (`vercel.json`)            |

Each version of a document has its own folder and never changes once someone may have accepted it. A new version is a new folder. Then update the redirects, the table on `/legal/`, the server's agreement variables, and the links between documents.

## Deploying (Vercel)

1. Put this folder in its own Git repository and push it. The workspace folder isn't one.
2. Vercel: Add New → Project → import the repository. **Framework preset: Other**, no build command, output directory `.`. `vercel.json` sets the same.
3. Domain: add `staging.nithly.com`. In Cloudflare, add the CNAME Vercel shows, as **DNS only**.
4. Deployment Protection: turn Vercel Authentication off for this project, or owners can't open the links from the dashboard.
5. On the staging API service in Render, set:

   | Variable             | Value                                                    |
   | -------------------- | -------------------------------------------------------- |
   | `TERMS_VERSION`      | `staging-2026-12`                                        |
   | `TERMS_URL`          | `https://staging.nithly.com/legal/terms/staging-2026-12/` |
   | `DPA_VERSION`        | `staging-2026-12`                                        |
   | `DPA_URL`            | `https://staging.nithly.com/legal/dpa/staging-2026-12/`   |
   | `AGREEMENTS_SUMMARY` | `Draft agreements for staging tests only.`               |

## Before production

- Have the documents written or approved with legal advice, and fill in every **[to decide]**.
- Publish them as a new version, for example `2027-01`, with the draft banner removed.
- Remove the `noindex` header and meta tags and `robots.txt`'s `Disallow`, and serve the site on `nithly.com`.
- Point the sign-in links at `https://app.nithly.com`.
- Set the production server's agreement variables to the new version's addresses.

## Checks

The pages have a strict Content Security Policy (`default-src 'none'`; styles and images from the site itself only), so inline styles and scripts are refused. Keep it that way: put styles in `assets/site.css`.
