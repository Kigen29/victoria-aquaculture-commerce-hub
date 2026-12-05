import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SITE = "https://www.lakevictoriaaquaculture.com";
const BRAND = "Lake Victoria Aquaculture";
const DEFAULT_IMAGE = `${SITE}/lovable-uploads/Lake_Victoria_Aquaculture_Logo-removebg-preview.png`;

interface PageMeta {
  /**
   * Page-specific title; the brand is appended when the result still fits. Leave it undefined
   * while the page's data is loading: the tags already in place (the prerendered page's own,
   * or the previous page's) are kept until it arrives, instead of flashing the default title.
   */
  title?: string;
  /** Up to ~155 characters; longer text is trimmed at a word boundary. */
  description?: string;
  image?: string | null;
  /** Keep the page out of search results (cart, account, checkout, not-found). */
  noIndex?: boolean;
}

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
  el.setAttribute("data-rh", "true"); // marks tags this hook manages, for scripts/prerender.mjs
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
  el.setAttribute("data-rh", "true");
}

function trim(text: string, max = 155) {
  const clean = text.replace(/<[^>]+>/g, " ").replace(/[#*_>`]/g, "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, clean.lastIndexOf(" ", max - 1)).replace(/[,;:.\s]+$/, "") + "…";
}

/**
 * Sets the title, description, canonical URL, robots and social tags for the current page.
 * index.html only carries the homepage defaults, so without this every route shared one title
 * and one description, and none had a canonical URL.
 */
export function usePageMeta({ title, description, image, noIndex = false }: PageMeta) {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!title) return;
    // Google shows roughly 60 characters; add the brand only when the result still fits.
    const branded = `${title} | ${BRAND}`;
    const fullTitle = title.includes(BRAND) || branded.length > 60 ? title : branded;
    const path = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
    const url = `${SITE}${path}`;
    const img = image ? (image.startsWith("http") ? image : `${SITE}${image.startsWith("/") ? "" : "/"}${image}`) : DEFAULT_IMAGE;

    document.title = fullTitle;
    setCanonical(url);
    setMeta("name", "robots", noIndex ? "noindex, follow" : "index, follow");
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", img);
    setMeta("name", "twitter:title", fullTitle);
    setMeta("name", "twitter:image", img);
    if (description) {
      const d = trim(description);
      setMeta("name", "description", d);
      setMeta("property", "og:description", d);
      setMeta("name", "twitter:description", d);
    }
  }, [title, description, image, noIndex, pathname]);
}
