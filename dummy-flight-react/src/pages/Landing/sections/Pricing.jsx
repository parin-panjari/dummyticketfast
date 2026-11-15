const tiers = [
  {
    name: "Single",
    price: "$8",
    unit: "per reservation",
    blurb: "One-way or round-trip reservation for a single traveller.",
    features: ["1 verifiable reservation", "PDF itinerary", "48-hour validity", "Email delivery"],
    cta: "Book now",
    highlight: false,
  },
  {
    name: "Round-trip +",
    price: "$12",
    unit: "per reservation",
    blurb: "Round-trip with a longer hold  ideal for Schengen visas.",
    features: ["Round-trip reservation", "7-day validity", "PDF + hotel-ready format", "Priority delivery"],
    cta: "Book now",
    highlight: true,
  },
  {
    name: "Family / Group",
    price: "$6",
    unit: "per passenger",
    blurb: "Discounted per-passenger rate for families and groups.",
    features: ["Up to 9 passengers", "Shared itinerary", "7-day validity", "Email + download"],
    cta: "Book now",
    highlight: false,
  },
];

export default function Pricing() {
  return (
    <section id="pricing" className="bg-slate-50 py-20">
      <div className="container-px">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Pricing</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Simple, local-currency pricing
          </h2>
          <p className="mt-4 text-ink-soft">
            Prices shown in USD. At checkout you'll see your local currency
            based on your country.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {tiers.map((t) => (
            <div
              key={t.name}
              className={`relative flex flex-col rounded-2xl p-7 ring-1 ${
                t.highlight
                  ? "bg-brand-950 text-white ring-brand-900 shadow-card"
                  : "bg-white text-ink ring-slate-100"
              }`}
            >
              {t.highlight && (
                <span className="absolute -top-3 left-7 rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold text-white">
                  Most popular
                </span>
              )}
              <h3 className="text-lg font-bold">{t.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold">{t.price}</span>
                <span className={t.highlight ? "text-brand-200" : "text-ink-muted"}>
                  {t.unit}
                </span>
              </div>
              <p className={`mt-3 text-sm ${t.highlight ? "text-brand-100" : "text-ink-muted"}`}>
                {t.blurb}
              </p>
              <ul className="mt-6 space-y-3 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <svg
                      viewBox="0 0 20 20"
                      className={`h-4 w-4 ${t.highlight ? "text-brand-300" : "text-brand-600"}`}
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.1 3.1 6.8-6.8a1 1 0 0 1 1.4 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <a
                href="#search"
                className={`mt-8 ${
                  t.highlight
                    ? "btn bg-white text-brand-900 hover:bg-brand-50"
                    : "btn-primary"
                }`}
              >
                {t.cta}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
