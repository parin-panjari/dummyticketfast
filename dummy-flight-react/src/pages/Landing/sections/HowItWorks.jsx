const steps = [
  {
    step: "01",
    title: "Search your flight",
    body: "Enter your route and dates. We pull real, live flight options so your itinerary looks exactly right.",
  },
  {
    step: "02",
    title: "Add passenger details",
    body: "Fill in traveller names as they appear on the passport. Book as a guest  no account required.",
  },
  {
    step: "03",
    title: "Pay securely",
    body: "Pay a small flat fee in your local currency via Stripe. We never store your card details.",
  },
  {
    step: "04",
    title: "Get your itinerary",
    body: "Receive a verifiable reservation and a PDF itinerary by email within minutes, ready for your visa file.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-slate-50 py-20">
      <div className="container-px">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            From search to itinerary in four steps
          </h2>
          <p className="mt-4 text-ink-soft">
            A fast, transparent flow designed for visa applicants and
            travellers who need proof of onward travel.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div
              key={s.step}
              className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 transition hover:shadow-card"
            >
              <span className="text-sm font-extrabold text-brand-200">
                {s.step}
              </span>
              <h3 className="mt-3 text-lg font-bold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
