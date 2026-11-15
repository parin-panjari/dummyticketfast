const STEPS = [
  { number: "01 / SEARCH", title: "Enter your plans", body: "Choose your airports, dates, passengers, and cabin. Search the available flight options for your route." },
  { number: "02 / REVIEW", title: "Check the details", body: "Review the itinerary, passenger count, and reservation fee before deciding whether to continue." },
  { number: "03 / CHECK OUT", title: "See the total first", body: "The checkout shows the amount requested by DummyTicketFast before you submit payment." },
];

const GUIDES = [
  { tag: "01 · SCHENGEN", title: "Flight reservation questions for Schengen travel", target: "faq-checklist" },
  { tag: "02 · UNITED KINGDOM", title: "What to check in a UK visitor travel itinerary", target: "faq-checklist" },
  { tag: "03 · ACCOMMODATION", title: "When an accommodation plan is requested", target: "faq-hotel" },
  { tag: "04 · BOOKING STATUS", title: "A booking reference and an airline PNR are different", target: "faq-pnr" },
  { tag: "05 · EXPLAINER", title: "Reservation document vs paid airline ticket", target: "faq-ticket" },
  { tag: "06 · TRAVEL DATES", title: "How to keep itinerary dates consistent", target: "faq-dates" },
];

const FAQS = [
  { id: "faq-ticket", question: "Is a flight reservation the same as a paid airline ticket?", answer: "No. A reservation or itinerary document is not automatically a paid, ticketed booking. Check what the relevant airline, border authority, or visa checklist requires for your situation." },
  { id: "faq-pnr", question: "Can I verify an airline PNR from this website today?", answer: "Not yet. This version searches flight offers and creates an internal booking reference; it does not create a live reservation in an airline or GDS system. The internal reference must not be treated as an airline-verifiable PNR." },
  { id: "faq-checklist", question: "Will this itinerary meet a Schengen, UK, US, or Canada visa requirement?", answer: "Requirements vary by destination, visa category, and application location. Check the current official checklist and confirm whether it asks for a proposed itinerary, an active reservation, or a ticket. DummyTicketFast cannot guarantee acceptance or visa approval." },
  { id: "faq-price", question: "Does the displayed airline fare get charged to me?", answer: "Search results label airline prices as estimates. The DummyTicketFast reservation fee is separate, and the checkout page shows the amount requested before you pay." },
  { id: "faq-dates", question: "How should I choose travel dates?", answer: "Use dates that match your application, accommodation plans, and intended trip. The current search form prevents past departure dates and requires a return date for round trips." },
  { id: "faq-hotel", question: "Can I search hotel reservations here?", answer: "Hotel search and checkout are not available in this version. The Hotel tab is shown as coming soon and is disabled." },
  { id: "faq-approval", question: "Does DummyTicketFast guarantee visa approval?", answer: "No. Visa decisions are made by the relevant authority. A flight search result or travel document cannot guarantee approval." },
];

export default function LandingDetails({ price, currencyCode = "INR" }) {
  return (
    <div className="fast-home-content">
      <section className="fast-trust-band" aria-label="Travel planning topics">
        <div className="fast-container fast-trust-inner">
          <span className="fast-mono-caption">TRAVEL PLANNING</span>
          <div className="fast-trust-items">
            {["Schengen trips", "UK visitor travel", "US visitor travel", "Canada visitor travel", "Onward travel plans"].map((item) => (
              <span className="fast-trust-item" key={item}><CheckIcon />{item}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="fast-how" id="how">
        <div className="fast-container">
          <SectionHeader label="HOW IT WORKS" title="Plan your flight in three simple steps." description="Search available flight options for your intended travel dates, review the details, and see the applicable service fee before proceeding to checkout." />
          <div className="fast-how-grid">
            {STEPS.map((step) => (
              <article className="fast-how-step" key={step.number}>
                <span className="fast-mono-caption">{step.number}</span>
                <h3 className="fast-display">{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="fast-services" id="services">
        <div className="fast-container">
          <SectionHeader label="SERVICES" title="Flight Search and Travel Planning Services" description="Explore flight options for your planned journey, compare available schedules and estimated fares, and understand the service fee before checkout." />
          <div className="fast-services-grid">
            <article className="fast-service-card">
              <span className="fast-service-icon"><PlaneIcon /></span>
              <div>
                <span className="fast-mono-caption">01 / FLIGHT SEARCH</span>
                <h3 className="fast-display">Compare flight options for your route.</h3>
                <p>Search schedules and estimated fares, then review the separate reservation fee before checkout.</p>
              </div>
              <a href="#flight-search" className="fast-text-link">Search flights <Arrow /></a>
            </article>
            <article className="fast-service-card dark">
              <span className="fast-service-icon"><HotelIcon /></span>
              <div>
                <span className="fast-mono-caption">02 / HOTEL</span>
                <h3 className="fast-display">Hotel search is coming later.</h3>
                <p>Hotel search and booking are not available in the current project, so this page won’t accept hotel orders.</p>
              </div>
              <span className="fast-soon-label">NOT AVAILABLE YET</span>
            </article>
          </div>
        </div>
      </section>

      <section className="fast-promise">
        <div className="fast-promise-inner">
          <span className="fast-mono-caption">THE DUMMYTICKETFAST STANDARD</span>
          <blockquote className="fast-display">Travel documents should be explained clearly, with <em>no confusion</em> about what is booked.</blockquote>
          <p>— DUMMYTICKETFAST</p>
        </div>
      </section>

      <section className="fast-audiences" id="partners">
        <div className="fast-container">
          <SectionHeader label="WHO IT’S FOR" title="Travellers today. Partners later." description="The customer flight search is available. Dedicated partner registration and hotel booking are not part of this version." />
          <div className="fast-audience-grid">
            <article className="fast-audience-card light">
              <div><span className="fast-mono-caption">FOR TRAVELLERS</span><h3 className="fast-display">Planning a visa trip?</h3><p>Search your route, compare options, and review the fee before checkout.</p></div>
              <a className="fast-text-link" href="#flight-search">Search flights <Arrow /></a>
            </article>
            <article className="fast-audience-card dark">
              <div><span className="fast-mono-caption">FOR TRAVEL PROFESSIONALS</span><h3 className="fast-display">Partner tools are in development.</h3><p>There is no partner signup or B2B order-management flow in the current app.</p></div>
              <span className="fast-soon-label">COMING LATER</span>
            </article>
          </div>
        </div>
      </section>

      <section className="fast-pricing" id="pricing">
        <div className="fast-container fast-pricing-grid">
          <div>
            <span className="fast-label">PRICING &amp; TRANSPARENCY</span>
            <h2 className="fast-display">Know what you’re paying for.</h2>
            <p className="fast-pricing-sub">The reservation service fee is shown separately from estimated airline fares. The checkout page shows the total requested before payment.</p>
            <div className="fast-from-price"><span className="fast-mono-caption">ONE-WAY RESERVATION FEE FROM</span><strong>{price || "Shown at checkout"}</strong><span>per traveller; passenger count can affect the total</span></div>
          </div>
          <ul className="fast-pricing-list">
            <li><CheckIcon />Flight options and estimated fares from the current search provider</li>
            <li><CheckIcon />A separate service fee displayed in {currencyCode}</li>
            <li><CheckIcon />Passenger, route, and date details to review before checkout</li>
            <li><CheckIcon />An internal booking reference from the current system</li>
            <li><CheckIcon />No airline-held reservation or airline-issued PNR in this version</li>
          </ul>
        </div>
      </section>

      <section className="fast-guides" id="guides">
        <div className="fast-container">
          <div className="fast-guides-top">
            <SectionHeader label="VISA TRAVEL GUIDES" title="Useful questions to check." description="These quick links jump to the relevant answer below. Always confirm requirements with the official authority." />
            <a href="#faq" className="fast-text-link">Go to FAQs <Arrow /></a>
          </div>
          <div className="fast-guides-grid">
            {GUIDES.map((guide) => (
              <a className="fast-guide-card" href={`#${guide.target}`} key={guide.title}>
                <span className="fast-mono-caption">{guide.tag}</span>
                <h3 className="fast-display">{guide.title}</h3>
                <span className="fast-guide-read">Quick answer <Arrow /></span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="fast-faq" id="faq">
        <div className="fast-container fast-faq-grid">
          <div className="fast-faq-side">
            <span className="fast-label">FAQ</span>
            <h2 className="fast-display">The questions worth answering.</h2>
            <p>Answers about the current flight search, fees, and the difference between a search result and a real booking.</p>
            <div className="fast-support-box"><strong>Need help?</strong><p>Use the booking page or booking verification link to look up an order created in this app.</p><a href="/verify-booking">Open booking verification <Arrow /></a></div>
          </div>
          <div className="fast-faq-list">
            {FAQS.map((faq) => (
              <details className="fast-faq-item" id={faq.id} key={faq.id}>
                <summary>{faq.question}<span aria-hidden="true">+</span></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="fast-final">
        <div className="fast-final-inner">
          <span className="fast-mono-caption">READY WHEN YOU ARE</span>
          <h2 className="fast-display">Start with your route.</h2>
          <p>Search flight options and review the service fee before checkout. This search does not issue an airline ticket or airline PNR.</p>
          <a href="#flight-search" className="fast-final-cta">Search flights <Arrow /></a>
        </div>
      </section>
    </div>
  );
}

function SectionHeader({ label, title, description, dark = false }) {
  return (
    <div className={`fast-section-header${dark ? " dark" : ""}`}>
      <div><span className="fast-label">{label}</span><h2 className="fast-display">{title}</h2></div>
      <p>{description}</p>
    </div>
  );
}

function CheckIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></svg>;
}

function PlaneIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 16-8-5V3.5a1.5 1.5 0 0 0-3 0V11l-8 5v2l8-2 1.5 5 1.5-1v-4l8 2z" /></svg>;
}

function HotelIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V8l9-5 9 5v13M3 21h18M9 21v-6h6v6" /></svg>;
}

function Arrow() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;
}
