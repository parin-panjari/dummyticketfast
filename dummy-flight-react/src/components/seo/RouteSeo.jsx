import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import PAGE_META from "../../seo/pageMeta.json";

const SITE_URL = "https://dummyticketfast.com";
const SITE_IMAGE = `${SITE_URL}/dummy-ticket-fast-logo.png`;

function normalizedPath(pathname) {
  return (pathname || "/").replace(/\/+$/, "") || "/";
}

function routeMeta(path) {
  if (path.startsWith("/guides")) return null; // Guide pages set their own article metadata.
  if (/^\/flights\/booking\/[^/]+$/i.test(path) || /^\/booking\/(?!verify$)[^/]+$/i.test(path)) {
    return { title: "Booking Confirmation | DummyTicketFast", description: "View your DummyTicketFast order confirmation.", indexable: false };
  }
  if (/^\/flights\/checkout\/[^/]+$/i.test(path)) return PAGE_META["/flights/checkout"];
  if (/^\/admin(?:\/|$)/i.test(path)) return { title: "Admin | DummyTicketFast", description: "", indexable: false, nofollow: true };
  return PAGE_META[path] || { title: "Page Not Found | DummyTicketFast", description: "The requested page could not be found.", indexable: false, nofollow: true };
}

function setMeta(attribute, key, value) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", value);
}

export default function RouteSeo() {
  const location = useLocation();

  useEffect(() => {
    const path = normalizedPath(location.pathname);
    const meta = routeMeta(path);
    if (!meta) return undefined;

    const robots = meta.indexable ? "index,follow" : `noindex,${meta.nofollow ? "nofollow" : "follow"}`;
    const canonical = document.head.querySelector('link[rel="canonical"]');
    if (meta.indexable) {
      const link = canonical || document.createElement("link");
      link.setAttribute("rel", "canonical");
      link.setAttribute("href", `${SITE_URL}${path === "/" ? "/" : `${path}/`}`);
      if (!canonical) document.head.appendChild(link);
    } else {
      canonical?.remove();
    }

    document.title = meta.title;
    setMeta("name", "description", meta.description);
    setMeta("name", "robots", robots);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:site_name", "DummyTicketFast");
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    setMeta("property", "og:url", `${SITE_URL}${path === "/" ? "/" : `${path}/`}`);
    setMeta("property", "og:image", SITE_IMAGE);
    setMeta("property", "og:image:alt", "DummyTicketFast logo");
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", meta.title);
    setMeta("name", "twitter:description", meta.description);
    setMeta("name", "twitter:image", SITE_IMAGE);

    let breadcrumbScript;
    if (meta.indexable && path !== "/") {
      const label = meta.title.split(" | ")[0];
      const breadcrumb = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: label },
        ],
      };
      breadcrumbScript = document.createElement("script");
      breadcrumbScript.type = "application/ld+json";
      breadcrumbScript.dataset.routeBreadcrumb = "true";
      breadcrumbScript.textContent = JSON.stringify(breadcrumb);
      document.head.appendChild(breadcrumbScript);
    }

    return () => breadcrumbScript?.remove();
  }, [location.pathname]);

  return null;
}
