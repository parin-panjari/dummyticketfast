import { useLocation } from "react-router-dom";
import { useGuideSeo, SITE_URL } from "./seo";
import "./guides.css";

const GUIDE_PATH = "/guides/schengen-visa-flight-requirements/";
const GUIDE_TITLE = "Schengen Visa Flight Requirements: A Complete Flight Planning Guide";
const SEO_TITLE = "Schengen Visa Flight Requirements | Itinerary & Travel Guide";
const META_DESCRIPTION = "Learn about flight itinerary requirements for a Schengen visa, when to book flights, return travel plans, reservation documents and common mistakes.";
const FEATURE_IMAGE = "https://images.unsplash.com/photo-1540500992178-cee51296f970?auto=format&fit=crop&w=1500&q=82";
const OFFICIAL_GUIDANCE = "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/applying-schengen-visa_en";

const TOC = [
  ["flight-ticket", "Do you need a flight ticket?"],
  ["flight-itinerary", "What is a flight itinerary?"],
  ["book-before-approval", "Should you book before approval?"],
  ["itinerary-details", "What should an itinerary include?"],
  ["return-flight", "Do you need a return itinerary?"],
  ["common-mistakes", "Common mistakes to avoid"],
  ["reservation-or-ticket", "Reservation or confirmed ticket?"],
  ["dummy-ticketfast", "How DummyTicketFast helps"],
  ["schengen-faq", "Frequently asked questions"],
  ["final-thoughts", "Final thoughts"],
];

const FAQS = [
  ["Is a flight ticket mandatory for a Schengen visa?", "There is no single flight-ticket rule that applies to every applicant in every situation. The European Commission lists supporting evidence relating to the purpose of stay, financial means, accommodation, and intention to return; the responsible consulate may request additional documents. Check its current checklist."],
  ["Can I apply for a Schengen visa without buying a flight ticket?", "Whether you can apply without purchasing a ticket depends on the instructions for your application. Check the official checklist for the country and location where you will apply before buying a non-refundable fare."],
  ["What is the difference between a flight itinerary and a paid airline ticket?", "An itinerary describes planned travel. A reservation is an actual booking made with an airline or authorized provider. A paid airline ticket is issued following purchase. They are different documents and should not be described interchangeably."],
  ["Should my flight dates match my hotel booking?", "Your travel dates should make sense across the documents in your application. If your accommodation dates differ from your planned flights, make sure the itinerary accurately explains your travel schedule."],
  ["Do Schengen authorities verify flight reservations?", "Verification and supporting-document requirements can vary by consulate and application. Submit accurate documentation and follow the current instructions for your case."],
  ["Can I use a dummy ticket for a Schengen visa?", "That depends on the relevant consulate's requirements and on what the document actually represents. Confirm what evidence is accepted and do not present a search result or non-reservation as a confirmed booking."],
  ["How early should I prepare my flight itinerary?", "Prepare your travel plan while organizing your application and allow time to check the route, dates, and consistency with other documents. The European Commission's overview says applications should be lodged at least 15 days before travel and no earlier than six months beforehand; confirm current guidance for your circumstances."],
  ["Does DummyTicketFast provide a verified airline PNR?", "No. The current platform provides flight-search options and an internal booking reference. It does not issue an airline PNR or provide an airline-verifiable reservation."],
];

const RELATED = [
  ["UK Visa Flight Requirements", "uk-visa-flight-requirements"],
  ["US Visa Flight Requirements", "us-visa-flight-requirements"],
  ["Canada Visa Flight Requirements", "canada-visa-flight-requirements"],
  ["What Is Proof of Onward Travel?", "proof-of-onward-travel"],
  ["Flight Itinerary vs Airline Ticket", "flight-itinerary-vs-airline-ticket"],
  ["Understanding Airline PNR", "what-is-airline-pnr"],
];

export default function GuideArticle() {
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: GUIDE_TITLE,
    description: META_DESCRIPTION,
    image: FEATURE_IMAGE,
    inLanguage: "en",
    mainEntityOfPage: `${SITE_URL}${GUIDE_PATH}`,
  };
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Travel Guides", item: `${SITE_URL}/guides/` },
      { "@type": "ListItem", position: 3, name: "Schengen Visa Flight Requirements", item: `${SITE_URL}${GUIDE_PATH}` },
    ],
  };
  useGuideSeo({ title: SEO_TITLE, description: META_DESCRIPTION, path: GUIDE_PATH, type: "article", image: FEATURE_IMAGE, structuredData: [articleSchema, breadcrumbSchema] });

  return (
    <main className="guide-page guide-article-page">
      <div className="guide-container">
        <nav className="guide-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/guides/">Travel Guides</a><span aria-hidden="true">/</span><span aria-current="page">Schengen Visa Flight Requirements</span></nav>
        <header className="guide-article-header">
          <span className="guide-eyebrow">SCHENGEN TRAVEL PLANNING</span>
          <h1>{GUIDE_TITLE}</h1>
          <p className="guide-article-dek">Planning a trip to Europe and applying for a Schengen visa? Learn how to review your planned flight itinerary, what travel details to check, and why you should follow the instructions for your application.</p>
          <div className="guide-article-meta"><span>Flight planning guide</span><span aria-hidden="true">·</span><span>General travel information</span></div>
        </header>

        <figure className="guide-featured-image">
          <img src={FEATURE_IMAGE} alt="Passenger aircraft parked at a European airport gate beside the terminal" width="1500" height="850" fetchPriority="high" />
          <figcaption>Always check the current visa-document checklist from the consulate handling your application.</figcaption>
        </figure>

        <div className="guide-reading-layout">
          <aside className="guide-toc" aria-label="On this page">
            <h2>On this page</h2>
            <nav><ol>{TOC.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ol></nav>
          </aside>

          <article className="guide-prose">
            <p>Many applicants are unsure whether they need to purchase a confirmed flight ticket before applying, whether a flight reservation is sufficient, or what information their itinerary should contain.</p>
              <p>The answer depends on the requirements of the embassy or consulate handling your application. Requirements can differ by application location, visa category, and individual circumstances. This guide explains how to organize a Schengen visa flight itinerary and which details to check; it is general information, not a promise that a particular document will be accepted.</p>

            <section id="flight-ticket">
              <h2>1. Do You Need a Flight Ticket for a Schengen Visa?</h2>
              <p>A fully paid flight ticket is not stated as a universal requirement for every Schengen visa application in the European Commission's general overview. The overview lists supporting documents relating to the purpose of stay, evidence of financial means and accommodation, and evidence of intention to return. It also says consulates may request additional documents. Check the official instructions for all Schengen visa travel documents required in your case.</p>
              <p>That general overview does not replace the checklist issued by the consulate responsible for your application. <a href={OFFICIAL_GUIDANCE} target="_blank" rel="noopener noreferrer">Read the European Commission's Schengen visa guidance</a>, then check the specific instructions and application-centre guidance that apply to you.</p>
              <ul><li>A proposed itinerary describes your intended travel plan.</li><li>A reservation is an actual booking with an airline or authorized provider.</li><li>A paid airline ticket is issued after purchasing a fare.</li></ul>
              <p>These documents are not interchangeable. Before buying a non-refundable ticket, confirm what the relevant consulate asks applicants to provide.</p>
              <aside className="guide-callout"><strong>Important</strong><p>Do not describe a proposed route, flight-search result, or internal order reference as an airline reservation or ticket.</p></aside>
            </section>

            <section id="flight-itinerary">
              <h2>2. What Is a Flight Itinerary for a Schengen Visa?</h2>
              <p>A flight itinerary for a Schengen visa application outlines planned travel, including departure, arrival, and return or onward details. What appears on the document depends on how it was created and whether any flights have actually been reserved or ticketed.</p>
              <p>When reviewing your travel plan, check the relevant details, which may include:</p>
              <ul><li>Passenger name as shown in the passport</li><li>Departure and arrival airports</li><li>Planned travel dates</li><li>Airline and flight numbers, where available</li><li>Connections and transit locations</li><li>Return or onward journey details</li></ul>
              <p>Make sure the information is consistent with the travel dates and other documents included in your application.</p>
            </section>

            <section id="book-before-approval">
              <h2>3. Should You Book a Flight Before Your Schengen Visa Is Approved?</h2>
              <p>Before purchasing a non-refundable flight, check whether the relevant consulate requires a ticket or accepts other evidence of travel plans. Do not assume every embassy or application centre follows the same document instructions.</p>
              <ol><li>Review the current official visa checklist for your application.</li><li>Confirm what type of flight evidence is requested.</li><li>Check your intended departure and return dates against your broader travel plan.</li><li>Read the fare's cancellation and refund conditions before paying for a booking.</li></ol>
              <p>The European Commission says short-stay applications should generally be submitted no earlier than six months before the intended trip and at least 15 days before travel. Processing and appointment availability can vary, so check current instructions directly with the responsible consulate.</p>
            </section>

            <section id="itinerary-details">
              <h2>4. What Should Your Schengen Visa Flight Itinerary Include?</h2>
              <p>Your travel plan should clearly explain how you intend to travel. Review these points before using an itinerary in an application:</p>
              <ul><li>Your passenger name matches your passport.</li><li>Departure and arrival dates are clear and consistent.</li><li>Your origin and destination airports are correct.</li><li>Connecting flights and transit details are included where relevant.</li><li>Your return or onward travel plans match the trip you describe.</li><li>For a multi-country visit, your route and dates make sense alongside your complete travel plan.</li></ul>
              <p>Do not alter a document in a way that misrepresents its booking status. If any detail changes, use accurate updated documents and follow the submission instructions.</p>
            </section>

            <section id="return-flight">
              <h2>5. Do You Need a Return Flight Itinerary?</h2>
              <p>Return or onward travel details may help explain your intended travel period. Questions about a return flight booking for a Schengen visa should be answered by the instructions for your application. Check the applicable consulate checklist instead of relying on a general rule.</p>
              <p>If you plan to visit several destinations, make sure the itinerary reflects the route you actually intend to follow. Avoid presenting an unconfirmed plan as an existing airline reservation.</p>
            </section>

            <section id="common-mistakes">
              <h2>6. Common Flight Itinerary Mistakes to Avoid</h2>
              <ul><li><strong>Name mismatch:</strong> Check the passenger name against the passport.</li><li><strong>Incorrect dates:</strong> Keep flight dates consistent with your application and other travel documents.</li><li><strong>Missing connections:</strong> Include relevant transit details in your plan.</li><li><strong>Unclear return plans:</strong> Make the intended return or onward journey understandable.</li><li><strong>Buying a non-refundable ticket too early:</strong> Check the consulate's requirements first.</li><li><strong>Confusing search results with reservations:</strong> A search result is not an airline reservation or confirmed ticket.</li><li><strong>Ignoring official instructions:</strong> Requirements can vary between consulates and application categories.</li></ul>
            </section>

            <section id="reservation-or-ticket">
              <h2>7. Can You Use a Flight Reservation Instead of a Confirmed Ticket?</h2>
              <p>This depends on the authority handling your application and the specific evidence it asks for. Some checklists may refer to a proposed itinerary or reservation, while others may request different supporting documents. The European Commission's general page does not set one flight-document rule for every applicant.</p>
              <p>Before submitting a flight reservation for a Schengen visa application, check the official checklist, whether the reservation must remain valid for a particular period, and that the document accurately represents its booking status. Never submit a flight-search result or internal booking reference as if it were an airline-issued reservation or PNR.</p>
            </section>

            <section id="dummy-ticketfast">
              <h2>8. How DummyTicketFast Helps with Flight Planning</h2>
              <p>DummyTicketFast helps travellers search flight routes and dates, compare available flight options, and review estimated fare information while planning their journey.</p>
              <h3>What the current service provides</h3>
              <ul><li>Flight search by route and date</li><li>Available flight options from the search provider</li><li>Estimated fare information</li><li>Display of the applicable service fee before checkout</li></ul>
              <p>The current service supports flight planning with search options, fare estimates, and service-fee details. If you need a reservation document, confirm its actual booking status and the requirements for your application before submitting it.</p>
            </section>

            <section id="schengen-faq" className="guide-faq">
              <h2>9. Frequently Asked Questions</h2>
              {FAQS.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}
            </section>

            <section id="final-thoughts">
              <h2>10. Final Thoughts</h2>
              <p>Preparing a clear flight itinerary can help you organize your Schengen visa application and explain your intended travel plans. Before submitting documents, check the official consulate requirements, keep your travel information consistent, and understand what is—and is not—booked.</p>
              <div className="guide-inline-cta"><h3>Explore flight options with DummyTicketFast</h3><p>Search routes, compare available flight options, and review estimated fares while planning your journey.</p><a href="/#flight-search" className="guide-cta-button">Explore Flight Options <span aria-hidden="true">→</span></a></div>
              <p className="guide-source-note"><strong>Official source:</strong> <a href={OFFICIAL_GUIDANCE} target="_blank" rel="noopener noreferrer">European Commission, Applying for a Schengen visa</a>. This article is general information; always check the current instructions issued by the consulate responsible for your application.</p>
            </section>
          </article>
        </div>

        <section className="guide-related" aria-labelledby="related-guides-heading">
          <div className="guide-related-heading"><span className="guide-eyebrow">CONTINUE READING</span><h2 id="related-guides-heading">Related travel guides</h2></div>
          <div className="guide-related-grid">{RELATED.map(([label, slug]) => <a key={slug} href={`/guides/${slug}/`}><span>{label}</span><span aria-hidden="true">→</span></a>)}</div>
        </section>
      </div>
    </main>
  );
}

export function GuidePlannedPage() {
  const slug = useLocation().pathname.split("/").filter(Boolean).pop();
  const label = RELATED.find(([, itemSlug]) => itemSlug === slug)?.[0] || "Travel guide";
  const title = `${label} | DummyTicketFast Travel Guides`;
  const description = `${label} is being prepared. Explore the available DummyTicketFast travel guide and verify current requirements with the relevant official authority.`;
  useGuideSeo({ title, description, path: `/guides/${slug}/`, robots: "noindex,follow", structuredData: { "@context": "https://schema.org", "@type": "WebPage", name: title, description } });

  return <main className="guide-page guide-planned"><div className="guide-container"><nav className="guide-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/guides/">Travel Guides</a><span aria-hidden="true">/</span><span aria-current="page">{label}</span></nav><div className="guide-planned-card"><span className="guide-eyebrow">COMING SOON</span><h1>{label}</h1><p>This guide is being prepared. In the meantime, explore our published Schengen flight-planning guide or return to all travel guides.</p><div><a className="guide-cta-button" href="/guides/schengen-visa-flight-requirements/">Read the Schengen Guide <span aria-hidden="true">→</span></a><a className="guide-planned-back" href="/guides/">View all guides</a></div></div></div></main>;
}
