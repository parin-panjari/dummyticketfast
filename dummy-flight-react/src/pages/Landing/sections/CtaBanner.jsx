export default function CtaBanner() {
  return (
    <section className="py-20">
      <div className="container-px">
        <div className="relative overflow-hidden rounded-3xl bg-brand-950 px-8 py-16 text-center">
          <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -right-16 h-64 w-64 rounded-full bg-brand-400/20 blur-3xl" />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Ready to complete your visa file?
            </h2>
            <p className="mt-4 text-brand-100">
              Get a verifiable flight reservation in minutes  book as a guest,
              pay in your local currency, and download your itinerary instantly.
            </p>
            <a href="#search" className="btn mt-8 bg-white text-brand-900 hover:bg-brand-50">
              Get your reservation
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
