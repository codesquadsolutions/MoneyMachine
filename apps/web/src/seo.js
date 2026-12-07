import { useEffect } from "react";
import {
  SEO,
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  ROBOTS_INDEX,
  ORG_JSON_LD,
  WEBSITE_JSON_LD,
  buildSoftwareApplicationJsonLd,
} from "./seo-data.js";

export { SEO, SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE, buildSoftwareApplicationJsonLd };

export function buildFaqPageJsonLd(faqPairs) {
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

/** HowTo schema for /how-it-works — steps: [{ title, body }] */
export function buildHowToJsonLd(steps, { name, description } = {}) {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: name || "How Flipur works",
    description:
      description ||
      "Flipur works on the user interface to give a different user experience. You still place every order yourself.",
    step: steps.map((item, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: item.title,
      text: item.body,
    })),
  };
}

function upsertMeta(selector, create) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
}

function setMetaContent(attr, key, content) {
  if (content == null || content === "") return;
  const el = upsertMeta(`meta[${attr}="${key}"]`, () => {
    const node = document.createElement("meta");
    node.setAttribute(attr, key);
    return node;
  });
  el.setAttribute("content", content);
}

function setCanonical(href) {
  const el = upsertMeta('link[rel="canonical"]', () => {
    const node = document.createElement("link");
    node.setAttribute("rel", "canonical");
    return node;
  });
  el.setAttribute("href", href);
}

function setJsonLdScript(id, graphs) {
  const existing = document.getElementById(id);
  if (existing) existing.remove();
  if (!graphs?.length) return;
  const script = document.createElement("script");
  script.id = id;
  script.type = "application/ld+json";
  script.textContent = JSON.stringify(graphs.length === 1 ? graphs[0] : graphs);
  document.head.appendChild(script);
}

/**
 * Keeps title, description, canonical, Open Graph, and Twitter tags in sync during client-side navigation.
 * The production build already ships the same values as static HTML per route (see vite-route-meta.js),
 * so crawlers and ad reviewers see them before JavaScript runs.
 */
export function useSeo({ title, description, path = "/", jsonLd, robots }) {
  useEffect(() => {
    const url = path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

    document.title = title;
    setMetaContent("name", "description", description);
    setCanonical(url);

    setMetaContent("name", "robots", robots || ROBOTS_INDEX);

    setMetaContent("property", "og:site_name", SITE_NAME);
    setMetaContent("property", "og:locale", "en_US");
    setMetaContent("property", "og:type", "website");
    setMetaContent("property", "og:title", title);
    setMetaContent("property", "og:description", description);
    setMetaContent("property", "og:url", url);
    setMetaContent("property", "og:image", DEFAULT_OG_IMAGE);

    setMetaContent("name", "twitter:card", "summary_large_image");
    setMetaContent("name", "twitter:title", title);
    setMetaContent("name", "twitter:description", description);
    setMetaContent("name", "twitter:image", DEFAULT_OG_IMAGE);

    // The static HTML ships its own JSON-LD; replace it with the per-page graph to avoid duplicates.
    document.getElementById("flipur-static-jsonld")?.remove();
    const graphs = [ORG_JSON_LD, WEBSITE_JSON_LD, ...(jsonLd || [])];
    setJsonLdScript("flipur-page-jsonld", graphs);

    return () => {
      document.getElementById("flipur-page-jsonld")?.remove();
    };
  }, [title, description, path, jsonLd, robots]);
}
