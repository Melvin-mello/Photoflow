import { useEffect } from "react";
import { BRAND } from "@/config/brand";

interface SeoOptions {
  title: string;
  description?: string;
  path?: string;
  image?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  noindex?: boolean;
}

function setMeta(attr: "name" | "property", key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

/** Sets title, description, canonical, OG/Twitter tags and JSON-LD for the current page. */
export function useSeo({ title, description = BRAND.description, path = "", image, jsonLd, noindex }: SeoOptions): void {
  const ld = jsonLd ? JSON.stringify(jsonLd) : "";
  useEffect(() => {
    const full = title.includes(BRAND.name) ? title : `${title} · ${BRAND.name}`;
    document.title = full;
    const url = `${BRAND.url}/${path.replace(/^\//, "")}`;
    const ogImage = image ?? `https://picsum.photos/seed/${encodeURIComponent(path || "home")}/1200/630`;
    setMeta("name", "description", description);
    setMeta("name", "robots", noindex ? "noindex,nofollow" : "index,follow");
    setMeta("property", "og:title", full);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:image", ogImage);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:site", BRAND.twitter);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = url;
    document.head.querySelectorAll('script[data-seo="ld"]').forEach((n) => n.remove());
    if (ld) {
      const s = document.createElement("script");
      s.type = "application/ld+json";
      s.dataset.seo = "ld";
      s.text = ld;
      document.head.appendChild(s);
    }
    window.scrollTo({ top: 0 });
  }, [title, description, path, image, ld, noindex]);
}
