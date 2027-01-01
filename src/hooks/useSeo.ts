import { useEffect } from "react";
import { BRAND } from "@/config/brand";

const SITE = "https://lumorama.nderitumelvin21.workers.dev";

interface Seo { title: string; description?: string; path?: string; image?: string; jsonLd?: object | object[]; noindex?: boolean; }

function tag(selector: string, make: () => HTMLElement): HTMLElement {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) { el = make(); document.head.appendChild(el); }
  return el;
}
function meta(attr: "name" | "property", key: string, content: string) {
  tag(`meta[${attr}="${key}"]`, () => { const m = document.createElement("meta"); m.setAttribute(attr, key); return m; }).setAttribute("content", content);
}

export function useSeo({ title, description = BRAND.description, image, jsonLd, noindex }: Seo) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : "";
  useEffect(() => {
    const full = title.includes("Lumorama") ? title : `${title} — Lumorama`;
    const url = SITE + (window.location.pathname.replace(/\/+$/, "") || "/");
    const img = new URL(image || "/og.png", SITE).href;
    document.title = full;
    meta("name", "description", description);
    meta("name", "robots", noindex ? "noindex" : "index, follow");
    meta("property", "og:title", full);
    meta("property", "og:description", description);
    meta("property", "og:url", url);
    meta("property", "og:image", img);
    const link = tag('link[rel="canonical"]', () => { const l = document.createElement("link"); l.setAttribute("rel", "canonical"); return l; });
    link.setAttribute("href", url);
    let script: HTMLScriptElement | undefined;
    if (ld) { script = document.createElement("script"); script.type = "application/ld+json"; script.textContent = ld; document.head.appendChild(script); }
    return () => { link.remove(); script?.remove(); meta("name", "robots", "index, follow"); };
  }, [title, description, image, ld, noindex]);
}
