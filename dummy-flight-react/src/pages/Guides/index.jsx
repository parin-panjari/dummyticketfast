import { useGuideSeo, SITE_URL } from "./seo";
import "./guides.css";

const photo = (id, width = 760) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=78`;
const GUIDE_CARDS = [
  { title: "Schengen Visa Flight Requirements", slug: "schengen-visa-flight-requirements", description: "Understand itinerary details, return plans, and what to check before preparing flight documents for a Schengen visa.", image: photo("photo-1540500992178-cee51296f970"), alt: "Airliner at a European airport gate", published: true, category: "EUROPE" },
  { title: "UK Visa Flight Requirements", slug: "uk-visa-flight-requirements", description: "Understand UK visitor visa travel requirements, flight plans, return journeys and supporting documents before arranging your trip.", image: photo("photo-1586441133374-ed1cb4007a47"), alt: "Travel documents prepared for a UK journey", published: true, category: "UNITED KINGDOM" },
  { title: "US Visa Flight Requirements", slug: "us-visa-flight-requirements", description: "Learn how to prepare US visitor visa travel plans, understand flight itinerary information and avoid booking mistakes before your visa interview.", image: photo("photo-1581553672347-95d9444c0d2c"), alt: "Travel essentials arranged for an international trip", published: true, category: "UNITED STATES" },
  { title: "Canada Visitor Visa Flight Requirements", slug: "canada-visa-flight-requirements", description: "Understand Canada visitor visa travel itinerary documents, flight details, accommodation information and how to prepare your travel plans.", image: photo("photo-1473213183008-891c09fe6404"), alt: "Travel documents prepared for a Canada visit", published: true, category: "CANADA" },
  { title: "What Is Proof of Onward Travel?", slug: "proof-of-onward-travel", description: "Learn what proof of onward travel means, when airlines or immigration authorities may request it, and how to plan your departure journey.", image: photo("photo-1540500992178-cee51296f970"), alt: "Passenger aircraft at an airport terminal", published: true, category: "TRAVEL PLANNING" },
  { title: "Flight Itinerary vs Airline Ticket", slug: "flight-itinerary-vs-airline-ticket", description: "Understand the difference between a flight itinerary, flight reservation, airline PNR and paid airline ticket before planning your journey.", image: photo("photo-1586441133374-ed1cb4007a47"), alt: "Travel documents arranged before a flight", published: true, category: "FLIGHT DOCUMENTS" },
  { title: "What Is an Airline PNR?", slug: "what-is-airline-pnr", description: "Learn what an airline PNR is, how booking references work, how to verify flight reservations and why a PNR is different from a ticket number.", image: photo("photo-1581553672347-95d9444c0d2c"), alt: "Traveller checking flight information before departure", published: true, category: "BOOKING REFERENCES" },
];

export default function GuidesIndex() {
  const title = "Travel Guides | Visa Flight Planning Guides | DummyTicketFast";
  const description = "Explore practical guides to flight itineraries, visa travel planning, onward travel, airline tickets, and booking references. Always confirm current requirements with the relevant authority.";
  const path = "/guides/";
  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description,
    url: `${SITE_URL}${path}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: GUIDE_CARDS.filter((guide) => guide.published).map((guide, index) => ({
        "@type": "ListItem", position: index + 1, name: guide.title, url: `${SITE_URL}/guides/${guide.slug}/`,
      })),
    },
  };
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Travel Guides", item: `${SITE_URL}${path}` },
    ],
  };
  useGuideSeo({ title, description, path, structuredData: [collectionSchema, breadcrumbSchema] });

  return (
    <main className="guide-page guide-index">
      <div className="guide-container">
        <nav className="guide-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Travel Guides</span></nav>
        <header className="guide-index-heading">
          <span className="guide-eyebrow">THE DUMMYTICKETFAST JOURNAL</span>
          <h1>Travel Guides</h1>
          <p>Clear, practical information for planning flight itineraries and preparing travel documents. Requirements can vary, so always check the current instructions from the authority handling your application.</p>
        </header>
        <div className="guide-card-grid">
          {GUIDE_CARDS.map((guide) => (
            <article className="guide-card" key={guide.slug}>
              <a className="guide-card-image" href={`/guides/${guide.slug}/`} aria-label={`${guide.published ? "Read" : "View planned guide"}: ${guide.title}`}>
                <img src={guide.image} alt={guide.alt} loading="lazy" decoding="async" width="760" height="480" />
                <span>{guide.category}</span>
              </a>
              <div className="guide-card-content">
                <h2><a href={`/guides/${guide.slug}/`}>{guide.title}</a></h2>
                <p>{guide.description}</p>
                <a className="guide-read-link" href={`/guides/${guide.slug}/`}>{guide.published ? "Read Guide" : "Guide in progress"}<span aria-hidden="true">→</span></a>
              </div>
            </article>
          ))}
        </div>
        <aside className="guide-index-note"><strong>Check current requirements.</strong> Visa and travel-document instructions can differ by application location and individual circumstances. Use official guidance before making a booking or submitting documents.</aside>
      </div>
    </main>
  );
}
