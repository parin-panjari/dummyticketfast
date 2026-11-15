import React, { useState } from "react";

const FAQS = [
  {
    question: "What does a flight search result show?",
    answer:
      "Search results show available flight options and estimated fare information for the route and dates you entered. A search result is not an airline-held reservation or paid ticket.",
  },
  {
    question: "Does a search result guarantee that an embassy will accept it?",
    answer:
      "No. Requirements vary by authority, visa category, and application. Check the current official checklist and submit documents that accurately reflect their status.",
  },
  {
    question: "Does DummyTicketFast issue an airline PNR or held reservation?",
    answer:
      "No. The current platform lets you search flight options and manage a DummyTicketFast order reference. It does not create an airline-held reservation or issue an airline PNR.",
  },
  {
    question: "Do I need to register or create an account to book?",
    answer:
      "You can search flights and continue through checkout as a guest. The order flow asks for the information needed to process the selected service.",
  },
  {
    question: "Are the displayed airline fares final?",
    answer:
      "Flight fares are estimates and can change. The DummyTicketFast service fee is separate; review the total shown at checkout before payment.",
  },
];

export default function FlightFaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (idx) => {
    setOpenIndex(openIndex === idx ? -1 : idx);
  };

  return (
    <section className="py-14 bg-white border-t border-slate-100">
      <div className="container-px max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <span className="eyebrow inline-flex items-center gap-1.5 font-bold">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            Got Questions?
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-1 text-sm text-slate-500 max-w-xl mx-auto">
            Answers about flight search, estimated fares, and the current service.
          </p>
        </div>

        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white shadow-xs overflow-hidden">
          {FAQS.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <div key={i} className="transition-colors">
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left hover:bg-slate-50/70 transition cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm font-bold text-slate-900">{faq.question}</span>
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-md border border-slate-200 bg-slate-50 text-slate-600 transition-transform ${
                      isOpen ? "rotate-180 bg-blue-50 text-blue-600 border-blue-200" : ""
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs text-slate-600 leading-relaxed bg-slate-50/30">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
