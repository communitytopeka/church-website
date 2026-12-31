# Community Church website

The static website for Community Church, Topeka (communitytopeka.com), hosted free on GitHub Pages.

- `src/pages/` holds one file per page (body only). The first line holds the page title and description.
- `scripts/site-config.mjs` holds church facts used everywhere (service time, address, Church Center links).
- `scripts/build.mjs` wraps every page in the shared header, footer and launcher and writes `_site/`.
- `scripts/fetch-events.mjs` reads the public Church Center events page. A GitHub Action runs it every hour, so anything listed publicly on Church Center appears on the Events page within about an hour.
- Text marked with the `todo` class shows highlighted in yellow until the real fact is filled in.

Build locally: `node scripts/fetch-events.mjs && node scripts/build.mjs`, then open `_site/`.
