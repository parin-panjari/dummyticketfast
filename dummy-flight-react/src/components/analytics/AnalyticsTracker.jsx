import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { sanitizeAnalyticsPath, trackAnalyticsEvent } from "../../analytics";
import publishedGuides from "../../pages/Guides/guides.json";

const PAGE_TITLES = {
  "/": "Home | DummyTicketFast",
  "/guides": "Travel Guides | DummyTicketFast",
  "/guides/schengen-visa-flight-requirements": "Schengen Visa Flight Requirements | DummyTicketFast",
  "/about-us": "About DummyTicketFast | DummyTicketFast",
  "/contact-us": "Contact DummyTicketFast | DummyTicketFast",
  "/refund-policy": "Refund and Cancellation Policy | DummyTicketFast",
  "/terms-and-conditions": "Terms & Conditions | DummyTicketFast",
  "/privacy-policy": "Privacy Policy | DummyTicketFast",
  "/flights": "Flight Search | DummyTicketFast",
  "/flights/results": "Flight Search Results | DummyTicketFast",
  "/flights/checkout": "Checkout | DummyTicketFast",
  "/flights/booking/:identifier": "Booking Confirmation | DummyTicketFast",
  "/booking/:identifier": "Booking Confirmation | DummyTicketFast",
  "/verify-booking": "Verify Booking | DummyTicketFast",
  "/booking/verify": "Verify Booking | DummyTicketFast",
  "/my-bookings": "My Bookings | DummyTicketFast",
  "/admin/users/:id": "Admin User Details | DummyTicketFast",
};

const GUIDE_TITLES = {
  "/guides/schengen-visa-flight-requirements": {
    guide_slug: "schengen-visa-flight-requirements",
    guide_title: "Schengen Visa Flight Requirements",
  },
};
publishedGuides.forEach((guide) => {
  PAGE_TITLES[guide.path.replace(/\/$/, "")] = `${guide.title} | DummyTicketFast`;
  GUIDE_TITLES[`/guides/${guide.slug}`] = { guide_slug: guide.slug, guide_title: guide.h1 };
});

export default function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    const path = sanitizeAnalyticsPath(location.pathname);
    // Query-string changes (for example a new flight search) are not separate
    // page views; the route changes still produce a new event.
    const signature = path;
    if (window.__dtfLastPageView === signature) return;
    window.__dtfLastPageView = signature;

    trackAnalyticsEvent("page_view", {
      page_location: `${window.location.origin}${path}`,
      page_path: path,
      page_title: PAGE_TITLES[path] || "DummyTicketFast",
    });

    const guide = GUIDE_TITLES[path];
    if (guide) trackAnalyticsEvent("view_guide", guide);
  }, [location.key, location.pathname]);

  return null;
}
