// Writes public/sitemap.xml before each build: the fixed pages plus every published blog post and
// CMS page in Supabase. If Supabase can't be reached the build still succeeds, with the fixed pages
// only, so a network blip never blocks a deploy.
import { readFileSync, writeFileSync } from "node:fs";

const SITE = "https://www.lakevictoriaaquaculture.com";
const STATIC = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/shop", changefreq: "daily", priority: "0.9" },
  { path: "/about", changefreq: "monthly", priority: "0.7" },
  { path: "/blog", changefreq: "weekly", priority: "0.7" },
  { path: "/contact", changefreq: "yearly", priority: "0.6" },
  { path: "/fresh-fish-nairobi", changefreq: "monthly", priority: "0.8" },
];
// Routes the app owns; a CMS page with one of these slugs is never reachable at /:slug.
const RESERVED = new Set(["auth", "shop", "cart", "blog", "about", "aboutus", "contact", "checkout", "order-success", "profile", "orders", "page", "fresh-fish-nairobi"]);

const client = readFileSync(new URL("../src/integrations/supabase/client.ts", import.meta.url), "utf8");
const url = client.match(/SUPABASE_URL = "([^"]+)"/)?.[1];
const key = client.match(/SUPABASE_PUBLISHABLE_KEY = "([^"]+)"/)?.[1];

async function rows(table) {
  if (!url || !key) return [];
  try {
    const res = await fetch(`${url}/rest/v1/${table}?select=slug,updated_at&published=eq.true`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`sitemap: could not read ${table} (${err.message}); continuing without it`);
    return [];
  }
}

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10));
const [posts, pages] = await Promise.all([rows("blog_posts"), rows("page_content")]);

const entries = [
  ...STATIC.map((s) => ({ ...s, lastmod: day() })),
  ...pages
    .filter((p) => p.slug && !RESERVED.has(p.slug))
    .map((p) => ({ path: `/${p.slug}`, lastmod: day(p.updated_at), changefreq: "yearly", priority: "0.4" })),
  ...posts
    .filter((p) => p.slug)
    .map((p) => ({ path: `/blog/${p.slug}`, lastmod: day(p.updated_at), changefreq: "monthly", priority: "0.6" })),
];

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries.map(
    (e) =>
      `  <url>\n    <loc>${SITE}${e.path}</loc>\n    <lastmod>${e.lastmod}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`,
  ),
  "</urlset>",
  "",
].join("\n");

writeFileSync(new URL("../public/sitemap.xml", import.meta.url), xml);
console.log(`sitemap: ${entries.length} URLs (${posts.length} posts, ${pages.length} CMS pages)`);
