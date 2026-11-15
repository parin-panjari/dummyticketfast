const features = [
  {
    title: "Verifiable reservations",
    body: "Each reservation comes with a booking reference you can check  real documentation, not a screenshot.",
    icon: "shield",
  },
  {
    title: "Real flight data",
    body: "Live schedules, airlines, and routes so your itinerary matches what embassies expect to see.",
    icon: "globe",
  },
  {
    title: "Multi-currency pricing",
    body: "Pay in your local currency with pricing tuned per country. No surprise conversion at checkout.",
    icon: "coins",
  },
  {
    title: "Instant PDF delivery",
    body: "Your itinerary lands in your inbox within minutes, formatted and ready to attach to your visa file.",
    icon: "bolt",
  },
  {
    title: "Guest checkout",
    body: "No account needed. Book, pay, and retrieve your reservation with a secure lookup link.",
    icon: "user",
  },
  {
    title: "Secure payments",
    body: "Payments run through Stripe. Card data never touches our servers  fully PCI-compliant.",
    icon: "lock",
  },
];

export default function Features() {
  return (
    <section id="features" className="py-20">
      <div className="container-px">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Features</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Everything you need for a clean visa file
          </h2>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="group rounded-2xl border border-slate-100 p-6 transition hover:border-brand-200 hover:shadow-card"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
                <Icon name={f.icon} />
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink">{f.title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Icon({ name }) {
  const paths = {
    shield: "M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3z",
    globe: "M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20",
    coins: "M12 6c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3zM5 9v6c0 1.7 3 3 7 3s7-1.3 7-3V9",
    bolt: "M13 2L4 14h6l-1 8 9-12h-6l1-8z",
    user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 20c0-3.3 3.6-6 8-6s8 2.7 8 6",
    lock: "M6 10V8a6 6 0 1112 0v2M5 10h14v10H5V10z",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
