import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  SEO,
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  ROBOTS_INDEX,
  ORG_JSON_LD,
  WEBSITE_JSON_LD,
  buildSoftwareApplicationJsonLd,
  sitemapPaths,
} from "./src/seo-data.js";
import { AEO_FAQS } from "./src/content/aeoFaq.js";
import { staticBodyForRoute } from "./src/content/seoStaticBody.js";

const escAttr = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function replaceOrInsert(html, matcher, tag) {
  if (matcher.test(html)) return html.replace(matcher, () => tag);
  return html.replace("</head>", () => `    ${tag}\n  </head>`);
}

function setMeta(html, attr, key, content) {
  const matcher = new RegExp(`<meta\\s[^>]*?${attr}="${key}"[^>]*?>`, "i");
  return replaceOrInsert(html, matcher, `<meta ${attr}="${key}" content="${escAttr(content)}" />`);
}

function urlFor(path) {
  return path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

function buildFaqPageJsonLd(faqPairs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqPairs.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

function injectStaticBody(html, route) {
  const body = staticBodyForRoute(route);
  // Place crawlable copy inside #root. React createRoot replaces it when JS runs.
  if (/<div id="root"><\/div>/i.test(html)) {
    return html.replace(/<div id="root"><\/div>/i, `<div id="root">${body}</div>`);
  }
  return html.replace(/<div id="root">[\s\S]*?<\/div>/i, `<div id="root">${body}</div>`);
}

/** Applies one route's title, description, canonical, robots, OG/Twitter tags, and JSON-LD to the HTML shell. */
export function applyRouteMeta(shell, route) {
  const url = urlFor(route.path);
  const robots = route.robots || ROBOTS_INDEX;
  let html = shell;

  html = replaceOrInsert(html, /<title>[\s\S]*?<\/title>/i, `<title>${escAttr(route.title)}</title>`);
  html = setMeta(html, "name", "description", route.description);
  html = setMeta(html, "name", "robots", robots);
  html = replaceOrInsert(html, /<link\s[^>]*?rel="canonical"[^>]*?>/i, `<link rel="canonical" href="${url}" />`);

  html = setMeta(html, "property", "og:site_name", SITE_NAME);
  html = setMeta(html, "property", "og:locale", "en_US");
  html = setMeta(html, "property", "og:type", "website");
  html = setMeta(html, "property", "og:title", route.title);
  html = setMeta(html, "property", "og:description", route.description);
  html = setMeta(html, "property", "og:url", url);
  html = setMeta(html, "property", "og:image", DEFAULT_OG_IMAGE);

  html = setMeta(html, "name", "twitter:card", "summary_large_image");
  html = setMeta(html, "name", "twitter:title", route.title);
  html = setMeta(html, "name", "twitter:description", route.description);
  html = setMeta(html, "name", "twitter:image", DEFAULT_OG_IMAGE);

  const graphs = [ORG_JSON_LD, WEBSITE_JSON_LD];
  if (route.path === "/") {
    graphs.push(buildSoftwareApplicationJsonLd());
    graphs.push(buildFaqPageJsonLd(AEO_FAQS));
  }
  const ld = `<script type="application/ld+json" id="flipur-static-jsonld">${JSON.stringify(graphs)}</script>`;
  html = html.replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, "");
  html = html.replace("</head>", () => `    ${ld}\n  </head>`);

  html = injectStaticBody(html, route);

  return html;
}

function buildSitemap() {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = sitemapPaths()
    .map((p) => `  <url><loc>${urlFor(p)}</loc><lastmod>${lastmod}</lastmod></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/**
 * Vite plugin: after the build, writes one static HTML file per route (home -> index.html,
 * /pricing -> pricing.html, /checkout/success -> checkout/success.html, 404.html) with that route's
 * own meta tags and crawlable body copy, so crawlers see correct metadata and text before JavaScript runs.
 * Firebase Hosting serves these via "cleanUrls": true (see firebase.json).
 */
export function routeMetaPlugin() {
  let outDir = "dist";
  return {
    name: "flipur-route-meta",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const shell = readFileSync(join(outDir, "index.html"), "utf8");
      for (const route of Object.values(SEO)) {
        const file = route.path === "/" ? "index.html" : `${route.path.replace(/^\//, "")}.html`;
        const target = join(outDir, file);
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, applyRouteMeta(shell, route));
      }
      writeFileSync(join(outDir, "sitemap.xml"), buildSitemap());
    },
  };
}
