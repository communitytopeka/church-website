// Builds the static site into _site/.
// Each file in src/pages is a page body. Its first line is an HTML comment
// holding JSON page settings: {"title": "...", "description": "...", "nav": "visit"}.
// Usage: node scripts/build.mjs
import fs from "node:fs";
import path from "node:path";
import { site, nav, footerHelp } from "./site-config.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "_site");
const pagesDir = path.join(root, "src", "pages");

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]
  );
}

function urlFor(file) {
  const rel = path.relative(pagesDir, file).replace(/\\/g, "/").replace(/\.html$/, "");
  if (rel === "index") return "/";
  if (rel === "404") return "/404.html";
  return "/" + rel.replace(/\/index$/, "") + "/";
}

function outFor(url) {
  if (url === "/404.html") return path.join(out, "404.html");
  return path.join(out, url, "index.html");
}

// ---------- events ----------
function loadEvents() {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(root, "data", "events.json"), "utf8"));
    return Array.isArray(data.events) ? data.events : [];
  } catch {
    return [];
  }
}

function eventCards(events) {
  if (!events.length) {
    return `<div class="empty-events reveal"><p>New events are on the way. In the meantime, see everything on <a href="${site.churchCenter}/registrations/events">Church Center</a>.</p></div>`;
  }
  return events
    .map(
      (e, i) => `
    <article class="event-card reveal tilt" style="--d:${i * 60}ms">
      <a class="event-media" href="${esc(e.url)}" aria-hidden="true" tabindex="-1">
        ${e.image ? `<img src="${esc(e.image)}" alt="" loading="lazy">` : `<span class="event-fallback">${esc((e.name || "?").slice(0, 1))}</span>`}
      </a>
      <div class="event-body">
        ${e.dates ? `<p class="event-date">${esc(e.dates)}</p>` : ""}
        <h3><a href="${esc(e.url)}">${esc(e.name)}</a></h3>
        ${e.summary ? `<p>${esc(e.summary)}</p>` : ""}
        <a class="btn btn-small" href="${esc(e.url)}">Register</a>
      </div>
    </article>`
    )
    .join("\n");
}

// ---------- layout ----------
function header(active) {
  const links = nav
    .map((n) => `<li><a href="${n.href}"${n.key === active ? ' aria-current="page"' : ""}>${n.label}</a></li>`)
    .join("");
  return `
<a class="skip" href="#main">Skip to content</a>
<header class="site-header" data-header>
  <div class="wrap header-inner">
    <a class="brand" href="/" data-logo aria-label="${esc(site.name)} home">
      <img class="brand-logo" src="/assets/img/logo-full-dark.png" alt="Community Church" width="800" height="166">
    </a>
    <button class="nav-toggle" aria-expanded="false" aria-controls="site-nav" data-nav-toggle>
      <span class="sr-only">Menu</span><span class="bars" aria-hidden="true"></span>
    </button>
    <nav id="site-nav" class="site-nav" data-nav>
      <ul>${links}</ul>
      <a class="btn btn-nav" href="/visit/">Plan a Visit</a>
    </nav>
  </div>
</header>`;
}

function footer() {
  const help = footerHelp.map((h) => `<li><a href="${h.href}">${h.label}</a></li>`).join("");
  return `
<div class="marquee marquee-footer" aria-hidden="true"><div class="marquee-track"><span>Encounter God</span><span>Become a Disciple</span><span>Change the World</span><span>Encounter God</span><span>Become a Disciple</span><span>Change the World</span><span>Encounter God</span><span>Become a Disciple</span><span>Change the World</span><span>Encounter God</span><span>Become a Disciple</span><span>Change the World</span></div></div>
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <img class="footer-logo" src="/assets/img/logo-full-light.png" alt="Community Church" width="800" height="166" loading="lazy">
      <p>Sundays at ${site.serviceTime}<br>${site.address}<br>${site.cityStateZip}</p>
      <p>Across the street from Washburn University.</p>
      <p><a href="${site.mapsUrl}">Get directions</a></p>
    </div>
    <div>
      <p class="footer-head">Get connected</p>
      <ul>
        <li><a href="/visit/">Plan a Visit</a></li>
        <li><a href="/events/">Events</a></li>
        <li><a href="/groups/">Groups</a></li>
        <li><a href="/next-steps/">Next Steps</a></li>
        <li><a href="/give/">Give</a></li>
        <li><a href="${site.forms.contact}">Contact us</a></li>
      </ul>
    </div>
    <div>
      <p class="footer-head">Find help</p>
      <ul>${help}<li><a href="/help/">All topics</a></li></ul>
    </div>
    <div>
      <p class="footer-head">Follow along</p>
      <ul>
        <li><a href="${site.social.instagram}">Instagram</a></li>
        <li><a href="${site.social.facebook}">Facebook</a></li>
        <li><a href="${site.social.youtube}">YouTube</a></li>
        <li><a href="/quick-facts/">Quick facts</a></li>
        <li><a href="${site.forms.prayer}">Prayer request</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <p>&copy; ${new Date().getFullYear()} Community Church, Topeka, Kansas. Encounter God, Become a Disciple, Change the World.</p>
  </div>
</footer>`;
}

function launcher() {
  return `
<div class="launcher" data-launcher>
  <div class="launcher-scrim" data-launcher-scrim></div>
  <div class="launcher-bubble" data-launcher-bubble role="status">Hey, new here? 👋</div>
  <button class="launcher-button" data-launcher-button aria-expanded="false" aria-controls="launcher-panel">
    <span class="launcher-icon" aria-hidden="true"><img src="/assets/img/logo-c-bone.png" alt=""></span>
    <span class="launcher-close" aria-hidden="true">&times;</span>
    <span class="sr-only">Open welcome menu</span>
  </button>
  <div class="launcher-panel" id="launcher-panel" data-launcher-panel role="dialog" aria-label="Welcome" hidden>
    <div class="launcher-head">
      <img class="launcher-avatar" src="/assets/img/logo-circle.png" alt="" width="48" height="48">
      <div>
        <p class="launcher-title">Welcome to Community!</p>
        <p class="launcher-sub">We'd love to meet you. Where would you like to start?</p>
      </div>
    </div>
    <ul class="launcher-links">
      <li><a href="/visit/"><span>📍</span>Plan a visit</a></li>
      <li><a href="/kids/"><span>🧒</span>What about my kids?</a></li>
      <li><a href="/watch/"><span>▶️</span>Watch a sermon</a></li>
      <li><a href="${site.forms.prayer}" data-open-in-church-center-modal="true"><span>🙏</span>Share a prayer request</a></li>
      <li><a href="${site.forms.contact}" data-open-in-church-center-modal="true"><span>💬</span>Ask us a question</a></li>
    </ul>
    <p class="launcher-foot">Sundays at ${site.serviceTime} &middot; ${site.address}</p>
  </div>
</div>`;
}

function jsonLd() {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Church",
    name: site.name,
    url: site.url,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address,
      addressLocality: "Topeka",
      addressRegion: "KS",
      postalCode: "66604",
      addressCountry: "US",
    },
    event: undefined,
    sameAs: Object.values(site.social),
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: "Sunday", opens: "10:00" }],
  });
}

function layout(meta, body, url) {
  const title = meta.title ? `${meta.title} | ${site.name}` : `${site.name} | Topeka, Kansas`;
  const canonical = site.url.replace(/\/$/, "") + (url === "/404.html" ? "/" : url);
  return `<!DOCTYPE html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${process.env.BASE_PATH || meta.noindex ? '<meta name="robots" content="noindex">' : ""}
<title>${esc(title)}</title>
<meta name="description" content="${esc(meta.description || site.description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(meta.description || site.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${site.url}assets/img/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#282828">
<link rel="icon" href="/assets/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Archivo:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/site.css?v=${site.version}">
${url === "/" ? `<script type="application/ld+json">${jsonLd()}</script>` : ""}
${meta.head || ""}
</head>
<body class="page-${esc(meta.nav || "none")}">
${header(meta.nav)}
<main id="main">
${body}
</main>
${footer()}
${meta.noLauncher ? "" : launcher()}
<script src="https://js.churchcenter.com/modal/v1" defer></script>
<script src="/assets/js/site.js?v=${site.version}" defer></script>
</body>
</html>`;
}

// BASE_PATH lets the preview live at username.github.io/church-website/.
// Leave it empty once the site is on communitytopeka.com.
const basePath = (process.env.BASE_PATH || "").replace(/\/$/, "");
const withBase = (html) =>
  basePath ? html.replace(/(href|src|action)="\/(?!\/)/g, `$1="${basePath}/`).replace(/url\(\/(?!\/)/g, `url(${basePath}/`) : html;

// ---------- build ----------
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(root, "assets"), path.join(out, "assets"), { recursive: true });

const events = loadEvents();
const urls = [];
for (const file of walk(pagesDir).filter((f) => f.endsWith(".html"))) {
  const raw = fs.readFileSync(file, "utf8");
  const m = raw.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\s*/);
  const meta = m ? JSON.parse(m[1]) : {};
  let body = m ? raw.slice(m[0].length) : raw;
  body = body
    .replaceAll("{{events}}", eventCards(events))
    .replace(/\{\{site\.([\w.]+)\}\}/g, (_, key) => key.split(".").reduce((o, k) => o?.[k], site) ?? "");
  const url = urlFor(file);
  const dest = outFor(url);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, withBase(layout(meta, body, url)));
  if (url !== "/404.html" && !meta.noindex) urls.push(url);
}

// sitemap, robots, CNAME
const base = site.url.replace(/\/$/, "");
fs.writeFileSync(
  path.join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .sort()
    .map((u) => `  <url><loc>${base}${u}</loc></url>`)
    .join("\n")}\n</urlset>\n`
);
fs.writeFileSync(path.join(out, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);
if (site.customDomain) fs.writeFileSync(path.join(out, "CNAME"), site.customDomain + "\n");
fs.writeFileSync(path.join(out, ".nojekyll"), "");

console.log(`Built ${urls.length + 1} pages, ${events.length} events -> _site/`);
