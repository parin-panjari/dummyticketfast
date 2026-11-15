const fs = require("fs");
const path = require("path");

const publicDir = path.resolve(__dirname, "../public");
const outputDir = path.resolve(__dirname, "../dist");
const pageMeta = require("../src/seo/pageMeta.json");
const guides = require("../src/pages/Guides/guides.json");

for (const entry of fs.readdirSync(publicDir, { withFileTypes: true })) {
  if (entry.name === "index.html") continue;
  fs.cpSync(path.join(publicDir, entry.name), path.join(outputDir, entry.name), { recursive: true });
}

// Give static crawlers and social previews route-specific metadata before the
// React app hydrates. React continues to own navigation and page rendering.
const publicRoutes = [
  ...Object.entries(pageMeta)
    .map(([route, meta]) => ({ route, ...meta })),
  { route: "/admin", title: "Admin | DummyTicketFast", description: "", indexable: false },
  { route: "/admin/login", title: "Admin Login | DummyTicketFast", description: "", indexable: false },
  ...guides.map((guide) => ({
    route: `/guides/${guide.slug}`,
    title: guide.title,
    description: guide.description,
    indexable: true,
    image: guide.image,
    imageAlt: guide.imageAlt,
  })),
];

function replaceMeta(html, selector, value) {
  const escaped = value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return html.replace(selector, `$1"${escaped}"$2`);
}

for (const route of publicRoutes) {
  const canonical = `https://dummyticketfast.com${route.route === "/" ? "/" : `${route.route}/`}`;
  let html = fs.readFileSync(path.join(outputDir, "index.html"), "utf8");
  if (route.route !== "/") {
    html = html.replace(/\s*<script type="application\/ld\+json">\s*\{[^]*?"@type":"Organization"[^]*?<\/script>/, "");
  }
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${route.title}</title>`);
  html = replaceMeta(html, /(<meta\s+name=?"?description"?\s+content=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, route.description);
  html = replaceMeta(html, /(<meta\s+name=?"?robots"?\s+content=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, route.indexable ? "index,follow" : "noindex,nofollow");
  if (route.indexable) html = replaceMeta(html, /(<link\s+rel=?"?canonical"?\s+href=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, canonical);
  else html = html.replace(/\s*<link\s+rel=?"?canonical"?[^>]*\/?\s*>/, "");
  html = replaceMeta(html, /(<meta\s+property=?"?og:title"?\s+content=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, route.title);
  html = replaceMeta(html, /(<meta\s+property=?"?og:description"?\s+content=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, route.description);
  html = replaceMeta(html, /(<meta\s+property=?"?og:url"?\s+content=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, canonical);
  html = replaceMeta(html, /(<meta\s+property=?"?og:image"?\s+content=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, route.image || "https://dummyticketfast.com/dummy-ticket-fast-logo.png");
  html = replaceMeta(html, /(<meta\s+property=?"?og:image:alt"?\s+content=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, route.imageAlt || "DummyTicketFast logo");
  html = replaceMeta(html, /(<meta\s+name=?"?twitter:title"?\s+content=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, route.title);
  html = replaceMeta(html, /(<meta\s+name=?"?twitter:description"?\s+content=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, route.description);
  html = replaceMeta(html, /(<meta\s+name=?"?twitter:image"?\s+content=)(?:"[^"]*"|[^\s>]+)(\s*\/?>)/, route.image || "https://dummyticketfast.com/dummy-ticket-fast-logo.png");

  const routeDir = path.join(outputDir, route.route.replace(/^\//, ""));
  fs.mkdirSync(routeDir, { recursive: true });
  fs.writeFileSync(path.join(routeDir, "index.html"), html);
}
