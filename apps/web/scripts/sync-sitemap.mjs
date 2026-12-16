import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(here, "..");
const { sitemapPaths } = await import(pathToFileURL(path.join(webRoot, "src", "seo-data.js")).href);
const today = new Date().toISOString().slice(0, 10);
const body = sitemapPaths()
  .map((p) => `  <url><loc>https://flipur.trade${p}</loc><lastmod>${today}</lastmod></url>`)
  .join("\n");
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.w3.org/2000/sitemap/0.9">\n${body}\n</urlset>\n`;
const out = path.join(webRoot, "public", "sitemap.xml");
await writeFile(out, xml, "utf8");
console.log(`Wrote ${out} (${sitemapPaths().length} urls)`);
