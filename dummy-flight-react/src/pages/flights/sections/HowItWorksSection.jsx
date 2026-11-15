import React from "react";

const STEPS = [
  {
    step: "01",
    title: "Search flight options",
    description:
      "Enter your route and travel dates, then review available schedules and estimated fares.",
  },
  {
    step: "02",
    title: "Review your order",
    description:
      "Choose an option and review the selected itinerary details, passenger information, and service fee before continuing.",
  },
  {
    step: "03",
    title: "Complete checkout",
    description:
      "After payment, view your DummyTicketFast order confirmation and any document included with the service. Checkout does not issue an airline ticket or airline PNR.",
  },
];

export default function HowItWorksSection() {
  return (
    <section className="py-14 bg-slate-50 border-t border-slate-100">
      <div className="container-px">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="eyebrow inline-flex items-center gap-1.5 font-bold">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
            Simple 3-Step Process
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight sm:text-3xl">
            How flight search works
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Search a route, review the order details, and see the amount before payment.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((s, idx) => (
            <div
              key={idx}
              className="relative rounded-lg border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between"
            >
              <div>
                <span className="inline-block text-2xl font-black text-blue-600/30 mb-3">
                  {s.step}
                </span>
                <h3 className="text-base font-bold text-slate-900 mb-2">{s.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{s.description}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-blue-600">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                <span>Review details before continuing</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
