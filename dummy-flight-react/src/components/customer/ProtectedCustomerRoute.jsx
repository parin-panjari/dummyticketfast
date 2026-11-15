import { Navigate, useLocation } from "react-router-dom";
import { useCustomerAuth } from "@context/CustomerAuthContext";

export default function ProtectedCustomerRoute({ children }) {
  const { isAuthenticated, loading } = useCustomerAuth();
  const location = useLocation();
  if (loading) return <div className="grid min-h-[60vh] place-items-center text-sm text-slate-500">Checking your account…</div>;
  if (!isAuthenticated) {
    const returnTo = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
  }
  return children;
}
