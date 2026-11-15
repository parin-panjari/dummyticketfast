import { useState } from "react";

const faqs = [
  {
    q: "Is a dummy flight reservation legal?",
    a: "Yes  it's a genuine temporary flight reservation used as proof of onward travel. It is a real, verifiable hold, not a confirmed purchased ticket. Always check your specific embassy's requirements before applying.",
  },
  {
    q: "Can I verify the reservation?",
    a: "Every reservation includes a booking reference so you can confirm it's live. We provide a verifiable document, not a screenshot or mock-up.",
  },
  {
    q: "How long is the reservation valid?",
    a: "Depending on the plan, holds are valid for 48 hours up to 7 days  enough time to submit your visa application.",
  },
  {
    q: "Do I need an account?",
    a: "No. You can book as a guest and retrieve your reservation later with a secure lookup link sent to your email.",
  },
  {
    q: "Which currencies can I pay in?",
    a: "Pricing is localized per country, and you pay in your local currency through Stripe wherever supported.",
  },
];

export default function Faq() {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="py-20">
      <div className="container-px max-w-3xl">
        <div className="text-center">
          <p className="eyebrow">FAQ</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Frequently asked questions
          </h2>
        </div>

        <div className="mt-12 divide-y divide-slate-100 rounded-2xl border border-slate-100">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="font-semibold text-ink">{f.q}</span>
                  <svg
                    viewBox="0 0 24 24"
                    className={`h-5 w-5 flex-shrink-0 text-brand-600 transition-transform ${
                      isOpen ? "rotate-45" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </button>
                {isOpen && (
                  <p className="px-6 pb-5 text-sm text-ink-muted">{f.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
