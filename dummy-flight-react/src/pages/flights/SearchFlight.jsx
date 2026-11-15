import React from "react";
import { Link } from "react-router-dom";
import FlightSearchForm from "./components/FlightSearchForm";
import FamousAirlinesSection from "./sections/FamousAirlinesSection";
import PopularRoutesSection from "./sections/PopularRoutesSection";
import TrustFeaturesSection from "./sections/TrustFeaturesSection";
import HowItWorksSection from "./sections/HowItWorksSection";
import FlightFaqSection from "./sections/FlightFaqSection";

export default function SearchFlight() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Header with Background Image & Flight Search Widget */}
      <section className="relative z-20 overflow-visible bg-slate-950 pb-20 pt-12 sm:pb-24 sm:pt-16 lg:pt-20">
        {/* Background Image with Cinematic Gradient Overlay */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <img
            src="https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=2000&auto=format&fit=crop"
            alt="Airplane in flight above clouds"
            className="h-full w-full object-cover object-center transform scale-105 filter brightness-[0.82]"
          />
          {/* Multi-layered gradient overlay for contrast and readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-slate-900/70 to-slate-950/90" />
          <div className="absolute inset-0 bg-blue-900/25 mix-blend-multiply" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-600/20 via-transparent to-transparent" />
        </div>

        <div className="container-px relative z-30">
          <header className="mx-auto mb-8 max-w-3xl text-center text-white">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Search flight options for your travel plans</h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-blue-50/90 sm:text-base">
              Compare available schedules and estimated fares for your route. Review the DummyTicketFast service fee before checkout.
            </p>
          </header>
          {/* Search Widget Form */}
          <div className="relative z-30">
            <FlightSearchForm />
          </div>
        </div>
      </section>

      {/* Famous Airlines Section (Direct User Request) */}
      <FamousAirlinesSection />

      {/* Popular Trending Routes Section */}
      <PopularRoutesSection />

      {/* Key Benefits & Trust Section */}
      <TrustFeaturesSection />

      {/* How It Works 3-Step Process */}
      <HowItWorksSection />

      {/* Frequently Asked Questions */}
      <FlightFaqSection />

      {/* Bottom CTA Banner */}
      <section className="py-14 bg-blue-600 text-white">
        <div className="container-px text-center max-w-2xl mx-auto">
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 mb-3">
            Ready to apply for your visa?
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Ready to compare flight options?
          </h2>
          <p className="mt-2 text-sm text-blue-100 leading-relaxed">
            Search available schedules and estimated fares, then review the service fee before checkout. Search results are not airline reservations or paid tickets.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/#flight-search"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-bold text-blue-600 shadow-sm hover:bg-blue-50 active:bg-blue-100 transition cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4-4" />
              </svg>
              <span>Search Flights Now</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
