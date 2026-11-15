import FlightSearchForm from "@pages/flights/components/FlightSearchForm";

export default function Hero({ price, currency }) {
  const features = [
    "Flight search",
    "Transparent pricing",
    "Online checkout",
  ];
  return (
    <section className="fast-hero">
      <div className="fast-hero-glow" aria-hidden="true" />
      <div className="fast-container fast-hero-grid">
        <div className="fast-hero-copy">
          <h1 className="fast-display">Plan Your Visa Travel with Clear <em>Flight Options.</em></h1>
          <p className="fast-lede">
            Search flight routes and dates, compare available flight options, and review
            the DummyTicketFast service fee before checkout.
          </p>

          <ul className="fast-hero-features">
            {features.map((item) => (
              <li key={item}><CheckIcon />{item}</li>
            ))}
          </ul>

          <div className="fast-price-note">
            <div>
              <span className="fast-mono-caption">RESERVATION FEE FROM</span>
              <strong>{price || "Check price"}</strong>
            </div>
            <span className="fast-price-meta">per traveller · final amount shown before payment</span>
          </div>

        </div>

        <aside id="flight-search" className="fast-search-card">
          <div className="fast-search-tabs" role="tablist" aria-label="Booking type">
            <button type="button" role="tab" aria-selected="true" className="fast-search-tab active">
              <PlaneIcon />Flight
            </button>
            <button type="button" role="tab" aria-selected="false" aria-disabled="true" disabled className="fast-search-tab unavailable" title="Hotel search is not available yet">
              <HotelIcon />Hotel <span className="fast-coming-soon">Soon</span>
            </button>
          </div>

          <div className="fast-search-body">
            <div className="fast-search-heading">
              <div>
                <span className="fast-label">PLAN YOUR ROUTE</span>
                <h2 className="fast-display">Search flights</h2>
              </div>
              <span className="fast-inr-badge">{currency?.symbol || "—"} {currency?.code || ""}</span>
            </div>
            <FlightSearchForm variant="fast" initial={{ tripType: "oneway" }} />
            <p className="fast-search-note">
              Flight fares are estimates. The reservation fee is separate; review the
              checkout total before paying.
            </p>
          </div>
        </aside>
      </div>
    </section>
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
