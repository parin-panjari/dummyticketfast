import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { readFlightQuery } from "./flightParams";
import { readSelectedFlight } from "./flightSelection";
import { reviewFlight, getReviewFlight, updateReviewFlight } from "@services/flights";
import { formatCurrencyAmount, useCurrency } from "@context/CurrencyContext";
import { formatDuration, stopsLabel, flightTime, flightDate, flightSegments } from "@utils/format";
import FlightDetailsModal from "./components/FlightDetailsModal";
import StripeWrapper from "@components/stripe/StripeWrapper";
import RazorpayWrapper from "@components/razorpay/RazorpayWrapper";
import config from "@config";
import CustomSelect from "@components/common/CustomSelect";
import { useCustomerAuth } from "@context/CustomerAuthContext";
import { trackAnalyticsEventOnce } from "../../analytics";

const PREFIXES = ["Mr", "Mrs", "Mstr", "Miss"];
const TYPE_LABEL = { adult: "Adult", child: "Child", infant: "Infant" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const buildSlots = (criteria) => {
  const slots = [];
  const adults = Number(criteria?.adults) || 1;
  const children = Number(criteria?.children) || 0;
  const infants = Number(criteria?.infants) || 0;
  for (let i = 0; i < adults; i += 1) slots.push("adult");
  for (let i = 0; i < children; i += 1) slots.push("child");
  for (let i = 0; i < infants; i += 1) slots.push("infant");
  return slots.map((type) => ({ type, prefix: "Mr", firstName: "", lastName: "" }));
};

export default function Checkout() {
  const { reviewId: paramReviewId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginCustomer } = useCustomerAuth();

  const reviewId = paramReviewId || searchParams.get("reviewId") || searchParams.get("id");

  const [loadingReview, setLoadingReview] = useState(!!reviewId);
  const [reviewData, setReviewData] = useState(null);
  const [flight, setFlight] = useState(null);
  const [criteria, setCriteria] = useState(() => readFlightQuery(searchParams));

  const [pax, setPax] = useState(() => buildSlots(criteria));
  const [email, setEmail] = useState("");
  const { pricing, currency: selectedCurrency } = useCurrency();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);

  // Fetch flight details from Review API by ID
  useEffect(() => {
    if (!reviewId) {
      const stash = readSelectedFlight(searchParams.get("id"));
      if (stash) setFlight(stash);
      setLoadingReview(false);
      return;
    }

    let active = true;
    setLoadingReview(true);
    getReviewFlight(reviewId)
      .then((res) => {
        if (!active) return;
        const data = res?.data;
        if (data) {
          setReviewData(data);
          setFlight(data.flight);

          const q = data.searchQuery || {};
          const adults = Number(q.adults) || 1;
          const children = Number(q.children) || 0;
          const infants = Number(q.infants) || 0;
          const tripType = q.tripType || data.flight?.tripType || "oneway";
          const newCriteria = { ...criteria, adults, children, infants, tripType };
          setCriteria(newCriteria);

          if (Array.isArray(data.passengers) && data.passengers.length > 0) {
            setPax(data.passengers);
          } else {
            setPax(buildSlots(newCriteria));
          }

          if (data.email || data.contact?.email) {
            setEmail(data.email || data.contact?.email || "");
          }

          // If booking was already paid, open direct booking detail page
          if (data.status === "paid") {
            const target = data.pnr || data.bookingReference || data.id || reviewId;
            navigate(`/flights/booking/${target}`, { replace: true });
            return;
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        const stash = readSelectedFlight(reviewId);
        if (stash) {
          setFlight(stash);
        } else {
          setError(err?.message || "Could not load flight details.");
        }
      })
      .finally(() => {
        if (active) setLoadingReview(false);
      });

    return () => {
      active = false;
    };
  }, [reviewId]);

  useEffect(() => {
    if (!flight || reviewData?.status === "paid") return;
    const checkoutKey = reviewData?.id || reviewId || searchParams.get("id");
    if (!checkoutKey) return;
    trackAnalyticsEventOnce(
      "begin_checkout",
      { currency: reviewData?.currency || selectedCurrency?.code },
      `begin_checkout_${checkoutKey}`
    );
  }, [flight, reviewData, reviewId, searchParams, selectedCurrency?.code]);

  const totalPax = criteria.adults + criteria.children + criteria.infants;

  const currencyCode = reviewData?.currency || selectedCurrency?.code || "INR";
  const money = (value) => formatCurrencyAmount(value, { code: currencyCode, decimals: reviewData?.currencyDecimals ?? 2 });

  const priceInfo = useMemo(() => {
    if (reviewData?.totalPrice != null) {
      return {
        total: reviewData.totalPrice,
        perPax: totalPax > 0 ? reviewData.totalPrice / totalPax : reviewData.totalPrice,
        perPassenger: true,
        name: "Base Fare"
      };
    }

    const key = criteria.tripType === "round" ? "roundtrip" : "oneway";
    const product = pricing?.products?.find((p) => p.key === key);
    const currency = pricing?.currency;
    if (!product || product.amount == null || !currency) return null;
    const perPax = product.amount / 10 ** currency.decimals;
    const total = product.perPassenger ? perPax * totalPax : perPax;
    return { perPax, total, perPassenger: product.perPassenger, name: product.name };
  }, [reviewData, pricing, criteria.tripType, totalPax]);

  if (loadingReview) {
    return (
      <section className="bg-slate-50 py-16">
        <div className="container-px">
          <div className="mx-auto max-w-lg rounded-2xl border border-slate-100 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-600 border-t-transparent" />
            <p className="mt-4 text-base font-semibold text-ink">Loading flight details…</p>
            <p className="mt-1 text-sm text-ink-muted">Fetching reservation details from the review API.</p>
          </div>
        </div>
      </section>
    );
  }

  if (!flight) {
    return (
      <section className="bg-slate-50 py-16">
        <div className="container-px">
          <div className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
            <p className="font-semibold text-ink">Your flight selection has expired or could not be found</p>
            <p className="mt-1 text-sm text-ink-muted">Please search again and pick a flight.</p>
            <Link to="/#flight-search" className="btn-primary mt-4">Back to search</Link>
          </div>
        </div>
      </section>
    );
  }

  const updatePax = (index, patch) =>
    setPax((arr) => arr.map((p, i) => (i === index ? { ...p, ...patch } : p)));

  const handleProceedToPayment = (e) => {
    if (e) e.preventDefault();
    setError("");
    if (pax.some((p) => !p.firstName.trim() || !p.lastName.trim())) {
      setError("Please fill in a first and last name for every passenger.");
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError("Please enter a valid email address for your reservation confirmation.");
      return;
    }

    setPaymentOpen(true);
  };

  const handleStripePaymentSuccess = async (paymentIntent) => {
    try {
      setLoadingReview(true);
      setError("");
      const res = await updateReviewFlight(reviewData?.id || reviewId, {
        passengers: pax,
        email: email.trim(),
        contact: { email: email.trim() },
        transactionId: paymentIntent?.id,
        paymentIntentId: paymentIntent?.id,
      });
      const confirmed = res?.data;
      const targetIdentifier = confirmed?.pnr || confirmed?.bookingReference || confirmed?.id || reviewId;
      navigate(`/flights/booking/${targetIdentifier}`, { replace: true });
    } catch (err) {
      setError(err?.message || "Failed to finalize flight booking. Please contact support.");
      setLoadingReview(false);
    }
  };

  const handleRazorpayPaymentSuccess = async (confirmed) => {
    const targetIdentifier = confirmed?.pnr || confirmed?.bookingReference || confirmed?.id || reviewId;
    navigate(`/flights/booking/${targetIdentifier}`, { replace: true });
  };

  if (booking) {
    const isPaid = booking.status === "paid";
    return (
      <section className="bg-slate-50 py-10">
        <div className="container-px">
          <div className="mx-auto max-w-lg rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
            <span
              className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${
                isPaid ? "bg-green-50 text-green-600" : "bg-amber-50 text-amber-600"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </span>
            <h1 className="mt-5 text-xl font-extrabold text-ink">
              {isPaid ? "Payment Successful & Order Confirmed" : "Order Created"}
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              {isPaid
                ? "Your payment has been confirmed and your DummyTicketFast order is recorded."
                : "Your order is pending payment. Keep your DummyTicketFast reference for the next step."}
            </p>
            <div className="mt-5 rounded-lg bg-slate-50 p-4 text-left text-sm space-y-2 border border-slate-100">
              <Row label="Booking Reference" value={booking.bookingReference || booking.pnr || booking.id} mono />
              {(booking.email || email) && (
                <Row label="Customer Email" value={booking.email || email} />
              )}
              {booking.transactionId && (
                <Row label="Transaction ID" value={booking.transactionId} mono />
              )}
              <Row
                label="Payment Status"
                value={
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                      isPaid ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {booking.status}
                  </span>
                }
              />
              <Row label="Passengers" value={String(booking.passengers?.length ?? pax.length)} />
              <Row label="Total Paid" value={money(booking.totalPrice)} strong />
            </div>

            <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
              <Link
                to={`/flights/booking/${booking.pnr || booking.bookingReference || booking.id}`}
                className="btn-primary w-full sm:flex-1 py-3 text-sm font-bold shadow-md shadow-brand-600/15"
              >
                View Full Booking Details →
              </Link>
              <Link
                to="/#flight-search"
                className="w-full sm:w-auto rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-ink-muted hover:bg-slate-50 hover:text-ink transition"
              >
                Book another
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  let counters = { adult: 0, child: 0, infant: 0 };
  const field =
    "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 transition";

  return (
    <section className="bg-slate-50 py-8">
      <div className="container-px">
        {/* Clean top navigation header: No progress stepper */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:text-brand-700 transition cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back to results
          </button>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Reservation &amp; Passenger Details
          </span>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1 space-y-5">
            {/* Flight Review Card with reliable logo fallback */}
            <FlightReviewCard flight={flight} onViewDetails={() => setDetailsOpen(true)} />

            {/* Checkout Form */}
            <form id="checkout-form" onSubmit={handleProceedToPayment} className="space-y-5">
              {/* Traveller details with custom dropdown & direct email delivery field */}
              <SectionCard
                title="Traveller details"
                subtitle=""
                icon="users"
              >
                <div className="space-y-4">
                  {pax.map((p, i) => {
                    counters[p.type] += 1;
                    const label = `${TYPE_LABEL[p.type]} ${counters[p.type]}`;
                    const isLead = i === 0;
                    return (
                      <div
                        key={i}
                        className="relative rounded-lg border border-slate-200/90 bg-white shadow-2xs transition-shadow hover:shadow-xs"
                        style={{ zIndex: pax.length - i + 5 }}
                      >
                        {/* Header bar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white shadow-xs">
                              {i + 1}
                            </span>
                            <span className="text-xs font-bold text-slate-900">
                              {label}
                            </span>
                          </div>
                        </div>

                        {/* Form Inputs Grid */}
                        <div className="p-4 sm:p-5">
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12 items-start">
                            {/* Title (CustomSelect) */}
                            <div className="sm:col-span-3 lg:col-span-2">
                              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                Title <span className="text-red-500">*</span>
                              </label>
                              <CustomSelect
                                value={p.prefix}
                                options={PREFIXES}
                                onChange={(val) =>
                                  updatePax(i, {
                                    prefix:
                                      typeof val === "object"
                                        ? val?.value || val?.target?.value
                                        : val,
                                  })
                                }
                                buttonClassName="h-11 text-sm font-medium text-slate-800"
                              />
                            </div>

                            {/* First Name */}
                            <div className="sm:col-span-4 lg:col-span-5">
                              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                First &amp; middle name <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="text"
                                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 placeholder:font-normal transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 hover:border-slate-400"
                                value={p.firstName}
                                onChange={(e) => updatePax(i, { firstName: e.target.value })}
                                placeholder="e.g. John Alexander"
                                autoComplete="given-name"
                                required
                              />
                            </div>

                            {/* Last Name */}
                            <div className="sm:col-span-5 lg:col-span-5">
                              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                Last name / Surname <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="text"
                                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 placeholder:font-normal transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 hover:border-slate-400"
                                value={p.lastName}
                                onChange={(e) => updatePax(i, { lastName: e.target.value })}
                                placeholder="e.g. Smith"
                                autoComplete="family-name"
                                required
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Email address section directly under all traveller details */}
                  <div className="pt-4 border-t border-slate-100">
                    <div className="mb-4 flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect width="20" height="16" x="2" y="4" rx="2" />
                          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </svg>
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Email</h3>
                        <p className="text-xs text-slate-500">We will send your booking confirmation and tickets here</p>
                      </div>
                    </div>

                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect width="20" height="16" x="2" y="4" rx="2" />
                          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </svg>
                      </span>
                      <input
                        type="email"
                        className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 placeholder:font-normal transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 hover:border-slate-400"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g. traveller@example.com"
                        autoComplete="email"
                        required
                      />
                    </div>
                  </div>
                </div>
              </SectionCard>

              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 border border-red-100 flex items-center gap-2">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-red-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}
            </form>
          </div>

          {/* Sticky Fare summary sidebar */}
          <aside className="lg:sticky lg:top-[5rem] lg:w-80 lg:shrink-0">
            <div className="rounded-lg border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
              <h3 className="font-bold text-ink">Fare summary</h3>
              {priceInfo ? (
                <>
                  <div className="flex items-center justify-between text-sm text-ink-soft">
                    <span>
                      {priceInfo.name}
                      {priceInfo.perPassenger ? ` × ${totalPax}` : ""}
                    </span>
                    <span className="font-semibold text-ink">{money(priceInfo.total)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-ink-soft">
                    <span>Taxes &amp; service fees</span>
                    <span className="font-semibold text-green-600">Included</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="font-bold text-ink">Total amount</span>
                    <span className="text-xl font-extrabold text-ink">{money(priceInfo.total)}</span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-ink-muted">Loading price…</p>
              )}

              <button
                type="button"
                onClick={handleProceedToPayment}
                className="btn-primary w-full py-3.5 text-base font-bold shadow-md shadow-brand-600/15 flex items-center justify-center gap-2 cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>Proceed to Payment</span>
              </button>
            </div>
          </aside>
        </div>
      </div>

      <FlightDetailsModal
        flight={flight}
        priceLabel={priceInfo ? money(priceInfo.total) : null}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
      />

      {config.paymentProvider === "razorpay" ? <RazorpayWrapper
        show={paymentOpen}
        setShow={setPaymentOpen}
        reviewId={reviewData?.id || reviewId}
        passengers={pax}
        email={email}
        contact={{ email }}
        onPaymentSuccess={handleRazorpayPaymentSuccess}
      /> : <StripeWrapper
        show={paymentOpen}
        setShow={setPaymentOpen}
        reviewId={reviewData?.id || reviewId}
        totalPrice={priceInfo?.total || 0}
        currency={currencyCode}
        passengers={pax}
        email={email}
        contact={{ email }}
        onPaymentSuccess={handleStripePaymentSuccess}
        onClose={() => setPaymentOpen(false)}
      />}
    </section>
  );
}

function FlightReviewCard({ flight, onViewDetails }) {
  const segments = flightSegments(flight);
  const roundTrip = segments.length > 1;
  const firstLeg = (flight.legs && flight.legs[0]) || {};
  const travelClass = flight.travelClass || flight.cabinClass || firstLeg.travelClass;
  const meta = [firstLeg.flightNumber, firstLeg.aircraft].filter(Boolean).join(" · ");
  const outbound = segments[0] || {};

  return (
    <div className="rounded-lg border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center gap-3">
        <div className="h-10 w-10 shrink-0 rounded-lg bg-slate-50 border border-slate-200 p-1 flex items-center justify-center overflow-hidden">
          {flight.airlineLogo ? (
            <img
              src={flight.airlineLogo}
              alt={flight.airline || "Airline"}
              className="h-full w-full object-contain"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                if (e.currentTarget.nextSibling) {
                  e.currentTarget.nextSibling.style.display = "flex";
                }
              }}
            />
          ) : null}
          <span
            className="h-full w-full items-center justify-center text-xs font-bold text-brand-700 bg-brand-50 rounded"
            style={{ display: flight.airlineLogo ? "none" : "flex" }}
          >
            {(flight.airlineCode || flight.airline || "FL").slice(0, 2).toUpperCase()}
          </span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{flight.airline || "Airline"}</p>
          <p className="truncate text-xs text-ink-muted">
            {flight.airlineCode}
            {meta ? ` · ${meta}` : ""}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {roundTrip && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              Round trip
            </span>
          )}
          {travelClass && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                String(travelClass).toLowerCase().includes("business")
                  ? "bg-purple-50 text-purple-700 border border-purple-200"
                  : String(travelClass).toLowerCase().includes("first")
                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                  : "bg-blue-50 text-blue-700 border border-blue-100"
              }`}
            >
              {travelClass}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {segments.map((seg, i) => {
          const dep = seg.departure || {};
          const arr = seg.arrival || {};
          return (
            <div key={i} className={i > 0 ? "border-t border-slate-100 pt-4" : ""}>
              {roundTrip && (
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  {i === 0 ? "Outbound" : "Return"}
                </p>
              )}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-2xl font-extrabold text-ink">{flightTime(dep.time)}</p>
                  <p className="text-sm font-semibold text-ink-soft">{dep.code}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{flightDate(dep.time)}</p>
                </div>

                <div className="flex flex-1 flex-col items-center">
                  <span className="text-xs text-ink-muted">{formatDuration(seg.durationMinutes)}</span>
                  <div className="my-1 flex w-full items-center gap-1">
                    <span className="h-2 w-2 rounded-full border-2 border-brand-400" />
                    <span className="h-px flex-1 bg-slate-200" />
                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-brand-400" fill="currentColor">
                      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5L21 16z" />
                    </svg>
                    <span className="h-px flex-1 bg-slate-200" />
                    <span className="h-2 w-2 rounded-full border-2 border-brand-400" />
                  </div>
                  <span className="text-xs font-medium text-brand-600">{stopsLabel(seg.stops)}</span>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-extrabold text-ink">{flightTime(arr.time)}</p>
                  <p className="text-sm font-semibold text-ink-soft">{arr.code}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{flightDate(arr.time)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <div className="min-w-0 space-y-1.5">

          {/* Default Baggage Allowance: 7 kg cabin & 15 kg check-in */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100/90 border border-slate-200/80 px-2 py-0.5 text-xs text-slate-700">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-brand-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="7" width="14" height="14" rx="2" />
                <path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
              </svg>
              <span>Cabin baggage: <strong className="font-semibold text-slate-900">7 kg</strong></span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100/90 border border-slate-200/80 px-2 py-0.5 text-xs text-slate-700">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-brand-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="6" width="18" height="15" rx="2" />
                <path d="M8 6V3a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3" />
              </svg>
              <span>Check-in baggage: <strong className="font-semibold text-slate-900">15 kg</strong></span>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onViewDetails}
          className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700 cursor-pointer self-start sm:self-auto"
        >
          View details
        </button>
      </div>
    </div>
  );
}

function SectionCard({ title, subtitle, icon, children }) {
  return (
    <div className="rounded-lg border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
          <Icon name={icon} />
        </span>
        <div>
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

function Icon({ name, className = "h-5 w-5" }) {
  if (name === "user" || name === "users") {
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }

  if (name === "mail") {
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect width="20" height="16" x="2" y="4" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  );
}

function Row({ label, value, mono, strong }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-ink-muted">{label}</span>
      <span
        className={`${mono ? "font-mono text-xs" : ""} ${strong ? "font-extrabold text-ink" : "font-semibold text-ink"} capitalize`}
      >
        {value}
      </span>
    </div>
  );
}
