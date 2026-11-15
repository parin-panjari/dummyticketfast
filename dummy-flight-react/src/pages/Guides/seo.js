import { useEffect } from "react";

const SITE_URL = "https://dummyticketfast.com";

export function useGuideSeo({ title, description, path, type = "website", image, structuredData, robots = "index,follow" }) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;
    const canonical = document.querySelector('link[rel="canonical"]') || document.createElement("link");
    const createdCanonical = !canonical.isConnected;
    const previousCanonical = canonical.getAttribute("href");
    if (createdCanonical) {
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", `${SITE_URL}${path}`);

    const metaValues = {
      description,
      robots,
      "og:type": type,
      "og:site_name": "DummyTicketFast",
      "og:title": title,
      "og:description": description,
      "og:url": `${SITE_URL}${path}`,
      "twitter:card": image ? "summary_large_image" : "summary",
      "twitter:title": title,
      "twitter:description": description,
      ...(image ? { "og:image": image, "twitter:image": image } : {}),
    };
    const priorMeta = Object.entries(metaValues).map(([key]) => {
      const selector = ["description", "robots"].includes(key) ? `meta[name="${key}"]` : `meta[property="${key}"]`;
      const nameSelector = key.startsWith("twitter:") ? `meta[name="${key}"]` : selector;
      let element = document.querySelector(nameSelector);
      const created = !element;
      if (!element) {
        element = document.createElement("meta");
        if (key.startsWith("og:")) element.setAttribute("property", key);
        else element.setAttribute("name", key);
        document.head.appendChild(element);
      }
      return { key, element, created, previous: element.getAttribute("content") };
    });
    Object.entries(metaValues).forEach(([key, value]) => {
      const item = priorMeta.find((entry) => entry.key === key);
      item.element.setAttribute("content", value);
    });

    const schema = document.createElement("script");
    schema.type = "application/ld+json";
    schema.dataset.guideStructuredData = "true";
    schema.textContent = JSON.stringify(structuredData);
    document.head.appendChild(schema);

    return () => {
      document.title = previousTitle;
      priorMeta.forEach(({ element, created, previous }) => {
        if (created) element.remove();
        else if (previous == null) element.removeAttribute("content");
        else element.setAttribute("content", previous);
      });
      if (createdCanonical) canonical.remove();
      else if (previousCanonical != null) canonical.setAttribute("href", previousCanonical);
      schema.remove();
    };
  }, [title, description, path, type, image, structuredData, robots]);
}

export { SITE_URL };
