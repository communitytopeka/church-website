// Reads the PUBLIC Church Center events page and writes data/events.json.
// Only events listed publicly on Church Center are included: anything unlisted
// in Planning Center never appears on that page, so it never reaches the site.
// No login or API key is used.
//
// If anything goes wrong, the existing data/events.json is left untouched
// (so the site keeps the last good list) and the script exits with code 1,
// which makes the GitHub Action fail and email the repo owner.
//
// Usage: node scripts/fetch-events.mjs   (add --debug to print what it saw)
import fs from "node:fs";
import path from "node:path";

const ORG = "https://topeka.churchcenter.com";
const LIST_URL = `${ORG}/registrations/events`;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outFile = path.join(root, "data", "events.json");
const debug = process.argv.includes("--debug");
const log = (...a) => debug && console.log(...a);

const UA = "Mozilla/5.0 (compatible; CommunityChurchSite/1.0; +https://communitytopeka.com)";

async function get(url, accept = "text/html") {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: accept } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

const decode = (s) =>
  String(s || "")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ").trim();

const clip = (t, n = 200) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(" ", n)).replace(/[,;:.\-–—]+$/, "") + "…");

const meta = (html, prop) => {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`, "i");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, "i");
  return decode((html.match(re) || html.match(re2) || [])[1]);
};

function fmtDate(d, opts) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", ...opts }).format(d);
}
function dateRange(startsAt, endsAt, allDay) {
  if (!startsAt) return "";
  const s = new Date(startsAt);
  const e = endsAt ? new Date(endsAt) : null;
  const day = { weekday: "short", month: "short", day: "numeric" };
  const time = { hour: "numeric", minute: "2-digit" };
  const sameDay = e && fmtDate(s, { dateStyle: "short" }) === fmtDate(e, { dateStyle: "short" });
  if (!e || sameDay) {
    return allDay ? fmtDate(s, day) : `${fmtDate(s, day)}, ${fmtDate(s, time).replace(":00", "")}`;
  }
  return `${fmtDate(s, { month: "short", day: "numeric" })} – ${fmtDate(e, { month: "short", day: "numeric" })}`;
}

// Strategy 1: Church Center answers JSON:API when asked for it.
async function fromJson() {
  const text = await get(`${LIST_URL}?include=next_signup_time,signup_location&per_page=100`, "application/vnd.api+json");
  const data = JSON.parse(text);
  if (!Array.isArray(data.data)) throw new Error("no data array");
  const included = new Map((data.included || []).map((i) => [`${i.type}:${i.id}`, i]));
  log("JSON attributes sample:", JSON.stringify(data.data[0]?.attributes || {}, null, 2).slice(0, 2000));
  return data.data.map((e) => {
    const a = e.attributes || {};
    const rel = e.relationships?.next_signup_time?.data;
    const t = rel ? included.get(`${rel.type}:${rel.id}`)?.attributes : null;
    return {
      id: String(e.id),
      name: decode(a.name),
      summary: clip(decode(a.summary || a.description_text || "")),
      image: a.logo_url || a.image_url || a.logo?.url || "",
      starts_at: t?.starts_at || a.starts_at || null,
      ends_at: t?.ends_at || a.ends_at || null,
      all_day: Boolean(t?.all_day ?? a.all_day),
      url: `${ORG}/registrations/events/${e.id}`,
    };
  });
}

// Strategy 2: read the HTML page, then each event's own page for its title, image and description.
async function fromHtml() {
  const html = await get(LIST_URL);
  log("HTML length:", html.length);
  // Each public event is an <article> card holding its link, name (h3) and date line (p).
  const cards = new Map();
  for (const chunk of html.split(/<article\b/).slice(1)) {
    const id = (chunk.match(/href="\/registrations\/events\/(\d+)"/) || [])[1];
    if (!id || cards.has(id)) continue;
    const h3 = (chunk.match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1];
    const afterH3 = h3 ? chunk.slice(chunk.indexOf(h3) + h3.length) : "";
    const p = (afterH3.match(/<p[^>]*>([\s\S]*?)<\/p>/) || [])[1];
    cards.set(id, { name: decode(h3?.replace(/<[^>]+>/g, "")), dates: decode(p?.replace(/<[^>]+>/g, "")) });
  }
  const ids = cards.size ? [...cards.keys()] : [...new Set([...html.matchAll(/\/registrations\/events\/(\d+)/g)].map((m) => m[1]))];
  log("Event ids found in HTML:", ids);
  if (!ids.length) throw new Error("no event links found in HTML");
  const events = [];
  for (const id of ids) {
    const url = `${ORG}/registrations/events/${id}`;
    const page = await get(url);
    const title = meta(page, "og:title") || decode((page.match(/<title>([^<]*)<\/title>/i) || [])[1]).replace(/\s*[|\-–]\s*Church Center.*$/i, "");
    const card = cards.get(id) || {};
    events.push({
      id,
      name: card.name || title.replace(/\s+-\s+Community Church$/i, ""),
      dates: card.dates || "",
      summary: clip(meta(page, "og:description")),
      image: meta(page, "og:image"),
      starts_at: null,
      ends_at: null,
      all_day: false,
      url,
    });
  }
  return events;
}

async function main() {
  let events = null;
  const errors = [];
  for (const [name, fn] of [["json", fromJson], ["html", fromHtml]]) {
    try {
      events = await fn();
      console.log(`Read ${events.length} public events from Church Center (${name}).`);
      break;
    } catch (err) {
      errors.push(`${name}: ${err.message}`);
      log(`Strategy ${name} failed:`, err.message);
    }
  }
  if (!events) throw new Error("Could not read Church Center events. " + errors.join(" | "));
  if (!events.length) console.log("Church Center lists no public events right now.");

  const now = Date.now();
  const cleaned = events
    .filter((e) => e.name)
    .filter((e) => !e.ends_at || new Date(e.ends_at).getTime() > now - 864e5)
    .map((e) => ({ ...e, dates: e.dates || dateRange(e.starts_at, e.ends_at, e.all_day) }));
  // Keep Church Center's own order.

  const next = JSON.stringify({ updated: new Date().toISOString(), events: cleaned }, null, 2) + "\n";
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, next);
  console.log(cleaned.map((e) => `- ${e.name} ${e.dates ? `(${e.dates})` : ""}`).join("\n"));
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
