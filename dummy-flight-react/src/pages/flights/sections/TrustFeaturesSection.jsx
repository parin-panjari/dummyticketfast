import React from "react";

const FEATURES = [
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
    title: "Available flight options",
    description:
      "Search available schedules and estimated fares for your selected route. Availability and fares can change.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
    title: "Review order details",
    description:
      "Check the selected option and the DummyTicketFast service fee on the checkout page before paying.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
    title: "Check official requirements",
    description:
      "Visa and travel-document requirements vary. Confirm what the authority handling your application requires.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
    title: "Understand what a search provides",
    description:
      "Flight search results are options, not airline-held reservations, paid tickets, or airline-issued PNRs.",
  },
];

export default function TrustFeaturesSection() {
  return (
    <section className="py-14 bg-white border-t border-slate-100">
      <div className="container-px">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="eyebrow inline-flex items-center gap-1.5 font-bold">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            FLIGHT SEARCH INFORMATION
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight sm:text-3xl">
            Plan with clear flight options
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Compare available schedules and estimated fares, then review the service fee before checkout.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((feat, i) => (
            <div
              key={i}
              className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-6 shadow-2xs hover:bg-white hover:border-blue-400 hover:shadow-sm transition duration-200"
            >
              <div className="grid h-12 w-12 place-items-center rounded-lg bg-blue-50 text-blue-600 mb-4">
                {feat.icon}
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">{feat.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{feat.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
