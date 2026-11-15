import { Link } from "react-router-dom";
import legalContent from "./legalContent.json";
import "./legal-pages.css";

function inlineContent(text, keyPrefix) {
  const pattern = /(\[[^\]]+\]\((?:https?:\/\/[^\s)]+|mailto:[^\s)]+|\/[^\s)]*)\)|\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g;
  return text.split(pattern).filter(Boolean).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    const markdownLink = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+|\/[^\s)]*)\)$/);
    if (markdownLink) {
      const [, label, url] = markdownLink;
      return url.startsWith("/")
        ? <Link key={key} to={url}>{label}</Link>
        : <a key={key} href={url} {...(url.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{label}</a>;
    }
    if (/^https?:\/\//.test(part)) return <a key={key} href={part} target="_blank" rel="noopener noreferrer">{part}</a>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={key}>{part.slice(2, -2)}</strong>;
    return part;
  });
}

function renderPolicy(markdown, prefix) {
  const nodes = [];
  let paragraph = [];
  let list = [];
  let listType = "";
  let index = 0;
  const flushParagraph = () => {
    if (!paragraph.length) return;
    nodes.push(<p key={`${prefix}-p-${index++}`}>{inlineContent(paragraph.join(" "), `${prefix}-inline-${index}`)}</p>);
    paragraph = [];
  };
  const flushList = () => {
    if (!list.length) return;
    const Tag = listType === "ordered" ? "ol" : "ul";
    nodes.push(<Tag key={`${prefix}-list-${index++}`}>{list.map((item, itemIndex) => <li key={`${prefix}-li-${itemIndex}`}>{inlineContent(item, `${prefix}-item-${itemIndex}`)}</li>)}</Tag>);
    list = [];
    listType = "";
  };

  markdown.split("\n").forEach((line) => {
    const text = line.trim();
    if (!text) { flushParagraph(); flushList(); return; }
    const heading2 = text.match(/^##\s+(.+)$/);
    const heading3 = text.match(/^###\s+(.+)$/);
    if (heading2 || heading3) {
      flushParagraph();
      flushList();
      const Tag = heading2 ? "h2" : "h3";
      nodes.push(<Tag key={`${prefix}-h-${index++}`}>{inlineContent((heading2 || heading3)[1], `${prefix}-heading-${index}`)}</Tag>);
      return;
    }
    const ordered = text.match(/^\d+\.\s+(.+)$/);
    const unordered = text.match(/^[-*]\s+(.+)$/);
    if (ordered || unordered) {
      flushParagraph();
      const nextType = ordered ? "ordered" : "unordered";
      if (list.length && nextType !== listType) flushList();
      listType = nextType;
      list.push((ordered || unordered)[1]);
      return;
    }
    flushList();
    paragraph.push(text);
  });
  flushParagraph();
  flushList();
  return nodes;
}

export default function LegalPage({ documentKey }) {
  const document = legalContent[documentKey];
  if (!document) return null;

  return (
    <main className="legal-page">
      <div className="legal-page-container">
        <nav className="legal-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{document.title}</span>
        </nav>
        <article className="legal-document">
          <header className="legal-document-header">
            <span className="legal-eyebrow">DUMMYTICKETFAST</span>
            <h1>{document.title}</h1>
            {document.updatedAt && <p>Last updated: {document.updatedAt}</p>}
          </header>
          <div className="legal-document-content">{renderPolicy(document.content, documentKey)}</div>
        </article>
      </div>
    </main>
  );
}
