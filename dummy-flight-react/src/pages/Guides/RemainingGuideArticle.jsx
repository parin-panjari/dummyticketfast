import { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useGuideSeo, SITE_URL } from "./seo";
import guides from "./guides.json";

const GUIDE_LINKS = {
  "uk-visa-flight-requirements": [
    ["Schengen visa flight requirements", "schengen-visa-flight-requirements"],
    ["US visa flight requirements", "us-visa-flight-requirements"],
    ["flight itinerary and airline ticket differences", "flight-itinerary-vs-airline-ticket"],
    ["understanding airline PNRs", "what-is-airline-pnr"],
  ],
  "us-visa-flight-requirements": [
    ["UK visa flight requirements", "uk-visa-flight-requirements"],
    ["Canada visitor visa flight requirements", "canada-visa-flight-requirements"],
    ["flight itinerary and airline ticket differences", "flight-itinerary-vs-airline-ticket"],
  ],
  "canada-visa-flight-requirements": [
    ["US visa flight requirements", "us-visa-flight-requirements"],
    ["UK visa flight requirements", "uk-visa-flight-requirements"],
    ["proof of onward travel", "proof-of-onward-travel"],
  ],
  "proof-of-onward-travel": [
    ["UK visa flight requirements", "uk-visa-flight-requirements"],
    ["US visa flight requirements", "us-visa-flight-requirements"],
    ["Canada visitor visa flight requirements", "canada-visa-flight-requirements"],
    ["flight itinerary and airline ticket differences", "flight-itinerary-vs-airline-ticket"],
  ],
  "flight-itinerary-vs-airline-ticket": [
    ["understanding airline PNRs", "what-is-airline-pnr"],
    ["Schengen visa flight requirements", "schengen-visa-flight-requirements"],
    ["UK visa flight requirements", "uk-visa-flight-requirements"],
  ],
  "what-is-airline-pnr": [
    ["flight itinerary and airline ticket differences", "flight-itinerary-vs-airline-ticket"],
    ["proof of onward travel", "proof-of-onward-travel"],
    ["Schengen visa flight requirements", "schengen-visa-flight-requirements"],
  ],
};

function slugify(text) {
  return text
    .replace(/^\d+\.\s*/, "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function renderInline(text, keyPrefix) {
  const pattern = /(\[[^\]]+\]\((?:https?:\/\/[^\s)]+|\/[^\s)]*)\)|\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g;
  const parts = text.split(pattern).filter(Boolean);
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)$/);
    if (link) {
      const isExternal = /^https?:\/\//.test(link[2]);
      return <a key={key} href={link[2]} {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{link[1]}</a>;
    }
    if (/^https?:\/\//.test(part)) {
      const url = part.replace(/[.,;]+$/, "");
      const trailing = part.slice(url.length);
      return <span key={key}><a href={url} target="_blank" rel="noopener noreferrer">{url}</a>{trailing}</span>;
    }
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={key}>{part.slice(2, -2)}</strong>;
    return part;
  });
}

function MarkdownContent({ source, prefix }) {
  const lines = source.split("\n");
  const nodes = [];
  let paragraph = [];
  let list = [];
  let listKind = "";
  let tableRows = [];
  let sequence = 0;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    nodes.push(<p key={`${prefix}-p-${sequence++}`}>{renderInline(paragraph.join(" "), `${prefix}-inline-${sequence}`)}</p>);
    paragraph = [];
  };
  const flushList = () => {
    if (!list.length) return;
    const ListTag = listKind === "ordered" ? "ol" : "ul";
    nodes.push(<ListTag key={`${prefix}-list-${sequence++}`}>{list.map((item, index) => <li key={`${prefix}-li-${sequence}-${index}`}>{renderInline(item, `${prefix}-item-${sequence}-${index}`)}</li>)}</ListTag>);
    list = [];
    listKind = "";
  };
  const flushTable = () => {
    if (!tableRows.length) return;
    const rows = tableRows.filter((row) => !/^\|?\s*:?-{3,}/.test(row));
    const cells = rows.map((row) => row.split("|").slice(1, -1).map((cell) => cell.trim()));
    const headers = cells.shift() || [];
    nodes.push(
      <div className="guide-table-wrap" key={`${prefix}-table-${sequence++}`}>
        <table>
          <thead><tr>{headers.map((cell, index) => <th key={index}>{renderInline(cell, `${prefix}-th-${index}`)}</th>)}</tr></thead>
          <tbody>{cells.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{renderInline(cell, `${prefix}-td-${rowIndex}-${cellIndex}`)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    tableRows = [];
  };
  const flushAll = () => { flushParagraph(); flushList(); flushTable(); };

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) { flushAll(); return; }
    if (trimmed.startsWith("|")) { flushParagraph(); flushList(); tableRows.push(trimmed); return; }
    const ordered = trimmed.match(/^\d+\.\s+(.*)$/);
    const unordered = trimmed.match(/^[-*]\s+(.*)$/);
    if (ordered || unordered) {
      flushParagraph();
      flushTable();
      const nextKind = ordered ? "ordered" : "unordered";
      if (list.length && nextKind !== listKind) flushList();
      listKind = nextKind;
      list.push((ordered || unordered)[1]);
      return;
    }
    flushList();
    flushTable();
    paragraph.push(trimmed);
  });
  flushAll();
  return nodes;
}

function extractContents(sections) {
  return sections
    .filter((section) => section.type !== "faq" && section.heading !== "Introduction")
    .map((section) => ({ title: section.heading, id: slugify(section.heading) }));
}

export default function RemainingGuideArticle() {
  const location = useLocation();
  const slug = location.pathname.split("/").filter(Boolean).pop();
  const guide = guides.find((item) => item.slug === slug);

  if (!guide) return null;

  const path = guide.path;
  const contents = extractContents(guide.sections);
  const related = GUIDE_LINKS[guide.slug] || [];
  const structuredData = useMemo(() => {
    const article = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: guide.h1,
      description: guide.description,
      image: guide.image,
      inLanguage: "en",
      mainEntityOfPage: `${SITE_URL}${path}`,
      publisher: { "@type": "Organization", name: "DummyTicketFast", url: SITE_URL },
      keywords: [guide.primaryKeyword, ...guide.secondaryKeywords].join(", "),
    };
    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Travel Guides", item: `${SITE_URL}/guides/` },
        { "@type": "ListItem", position: 3, name: guide.h1, item: `${SITE_URL}${path}` },
      ],
    };
    return [article, breadcrumb];
  }, [guide, path]);

  useGuideSeo({ title: guide.title, description: guide.description, path, image: guide.image, structuredData, robots: "index,follow" });

  return (
    <main className="guide-page guide-article-page">
      <div className="guide-container">
        <nav className="guide-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span>
          <Link to="/guides/">Travel Guides</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{guide.h1}</span>
        </nav>

        <header className="guide-article-header">
          <span className="guide-eyebrow">{guide.primaryKeyword}</span>
          <h1>{guide.h1}</h1>
          <p className="guide-article-dek">{guide.description}</p>
          <div className="guide-article-meta"><span>Travel planning guide</span></div>
        </header>

        <figure className="guide-featured-image">
          <img src={guide.image} alt={guide.imageAlt} width="1500" height="850" fetchPriority="high" />
          <figcaption>Review the current official travel and visa guidance for your circumstances.</figcaption>
        </figure>

        <div className="guide-reading-layout">
          <aside className="guide-toc" aria-label="On this page">
            <h2>On this page</h2>
            <nav><ol>
              <li><a href="#introduction">Introduction</a></li>
              {contents.map((item) => <li key={item.id}><a href={`#${item.id}`}>{item.title.replace(/^\d+\.\s*/, "")}</a></li>)}
              {guide.sections.some((section) => section.type === "faq") && <li><a href="#frequently-asked-questions">Frequently asked questions</a></li>}
            </ol></nav>
          </aside>

          <article className="guide-prose">
            {guide.sections.map((section, index) => {
              if (section.heading === "Introduction") {
                return <section id="introduction" key={section.heading} className="guide-introduction"><h2>Introduction</h2><MarkdownContent source={section.content} prefix={`intro-${index}`} /></section>;
              }
              if (section.type === "faq") {
                return (
                  <section id="frequently-asked-questions" className="guide-faq" key="faq">
                    <h2>Frequently Asked Questions</h2>
                    {section.items.map(({ question, answer }) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><MarkdownContent source={answer} prefix={`faq-${slugify(question)}`} /></details>)}
                  </section>
                );
              }
              return (
                <section id={slugify(section.heading)} key={section.heading}>
                  <h2>{section.heading}</h2>
                  <MarkdownContent source={section.content} prefix={`section-${index}`} />
                </section>
              );
            })}
          </article>
        </div>

        <section className="guide-inline-cta guide-article-cta">
          <h3>Plan your journey with clear flight options</h3>
          <p>Search routes and dates, compare available flight options, and review the service fee before checkout.</p>
          <Link to="/#flight-search" className="guide-cta-button">Explore flight options <span aria-hidden="true">→</span></Link>
        </section>

        <section className="guide-related" aria-labelledby="related-guides-heading">
          <div className="guide-related-heading"><span className="guide-eyebrow">CONTINUE READING</span><h2 id="related-guides-heading">Related travel guides</h2></div>
          <div className="guide-related-grid">
            {related.map(([label, relatedSlug]) => <Link key={relatedSlug} to={`/guides/${relatedSlug}/`}><span>{label}</span><span aria-hidden="true">→</span></Link>)}
          </div>
        </section>
      </div>
    </main>
  );
}

