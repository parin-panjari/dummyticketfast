import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import MainLayout from "@components/layout/MainLayout";
import Landing from "@pages/Landing";
import SearchFlight from "@pages/flights/SearchFlight";
import FlightResults from "@pages/flights/FlightResults";
import Checkout from "@pages/flights/Checkout";
import BookingDetails from "@pages/flights/BookingDetails";
import VerifyBooking from "@pages/flights/VerifyBooking";
import MyBookings from "@pages/customer/MyBookings";
import CustomerAuth from "@pages/customer/CustomerAuth";
import ProtectedCustomerRoute from "@components/customer/ProtectedCustomerRoute";
import NotFound from "@pages/NotFound";
import GuidesIndex from "@pages/Guides";
import GuideArticle from "@pages/Guides/GuideArticle";
import RemainingGuideArticle from "@pages/Guides/RemainingGuideArticle";
import LegalPage from "@pages/Legal/LegalPage";
import { AdminAuthProvider } from "@context/AdminAuthContext";
import { CustomerAuthProvider } from "@context/CustomerAuthContext";
import ProtectedAdminRoute from "@components/admin/ProtectedAdminRoute";
import AnalyticsTracker from "@components/analytics/AnalyticsTracker";
import RouteSeo from "@components/seo/RouteSeo";

// Admin is a separate, lazy-loaded bundle so it never weighs on the storefront.
const AdminLayout = lazy(() => import("@components/admin/AdminLayout"));
const AdminLogin = lazy(() => import("@pages/admin/AdminLogin"));
const Dashboard = lazy(() => import("@pages/admin/Dashboard"));
const Pricing = lazy(() => import("@pages/admin/Pricing"));
const Vendors = lazy(() => import("@pages/admin/Vendors"));
const Bookings = lazy(() => import("@pages/admin/Bookings"));
const Users = lazy(() => import("@pages/admin/Users"));
const UserDetails = lazy(() => import("@pages/admin/Users/UserDetails"));
const Payments = lazy(() => import("@pages/admin/Payments"));
const Placeholder = lazy(() => import("@pages/admin/Placeholder"));

function AdminFallback() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
    </div>
  );
}

function ScrollToHashTarget() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) return undefined;
    const timer = window.setTimeout(() => {
      const targetId = decodeURIComponent(hash.slice(1));
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <AdminAuthProvider>
      <CustomerAuthProvider>
        <AnalyticsTracker />
        <RouteSeo />
        <ScrollToHashTarget />
        <Suspense fallback={<AdminFallback />}>
          <Routes>
            {/* Public storefront */}
            <Route element={<MainLayout />}>
              <Route path="/" element={<Landing />} />
              <Route path="/guides" element={<GuidesIndex />} />
              <Route path="/guides/schengen-visa-flight-requirements" element={<GuideArticle />} />
              <Route path="/guides/uk-visa-flight-requirements" element={<RemainingGuideArticle />} />
              <Route path="/guides/us-visa-flight-requirements" element={<RemainingGuideArticle />} />
              <Route path="/guides/canada-visa-flight-requirements" element={<RemainingGuideArticle />} />
              <Route path="/guides/proof-of-onward-travel" element={<RemainingGuideArticle />} />
              <Route path="/guides/flight-itinerary-vs-airline-ticket" element={<RemainingGuideArticle />} />
              <Route path="/guides/what-is-airline-pnr" element={<RemainingGuideArticle />} />
              <Route path="/about-us" element={<LegalPage documentKey="about" />} />
              <Route path="/contact-us" element={<LegalPage documentKey="contact" />} />
              <Route path="/refund-policy" element={<LegalPage documentKey="refund" />} />
              <Route path="/terms-and-conditions" element={<LegalPage documentKey="terms" />} />
              <Route path="/privacy-policy" element={<LegalPage documentKey="privacy" />} />
              <Route path="/flights" element={<SearchFlight />} />
              <Route path="/flights/results" element={<FlightResults />} />
              <Route path="/flights/checkout" element={<Checkout />} />
              <Route path="/flights/checkout/:reviewId" element={<Checkout />} />
              <Route path="/flights/booking/:identifier" element={<BookingDetails />} />
              <Route path="/booking/:identifier" element={<BookingDetails />} />
              <Route path="/verify-booking" element={<VerifyBooking />} />
              <Route path="/booking/verify" element={<VerifyBooking />} />
              <Route path="/login" element={<CustomerAuth />} />
              <Route path="/register" element={<CustomerAuth />} />
              <Route path="/account" element={<ProtectedCustomerRoute><MyBookings /></ProtectedCustomerRoute>} />
              <Route path="/my-bookings" element={<ProtectedCustomerRoute><MyBookings /></ProtectedCustomerRoute>} />
            </Route>

          {/* Admin */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminLayout />
              </ProtectedAdminRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="bookings" element={<Bookings />} />
            <Route path="users" element={<Users />} />
            <Route path="users/:id" element={<UserDetails />} />
            <Route path="payments" element={<Payments />} />
            <Route path="currency" element={<Pricing />} />
            <Route path="vendors" element={<Vendors />} />
            <Route path="audit" element={<Placeholder title="Audit log" icon="shield" />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </CustomerAuthProvider>
  </AdminAuthProvider>
  );
}
