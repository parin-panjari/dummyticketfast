import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useCustomerAuth } from "@context/CustomerAuthContext";
import { requestCustomerLoginCode, requestCustomerRegistrationCode, verifyCustomerCode } from "@services/customer";

const cleanReturnPath = (value) => value && value.startsWith("/") && !value.startsWith("//") ? value : "/account";

export default function CustomerAuth() {
  const location = useLocation();
  const navigate = useNavigate();
  const { customer, isAuthenticated, loading: authLoading, loginCustomer } = useCustomerAuth();
  const registration = location.pathname === "/register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [devOtp, setDevOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const returnTo = cleanReturnPath(new URLSearchParams(location.search).get("returnTo"));

  if (authLoading) return <AuthLoading />;
  if (isAuthenticated) return <Navigate to={returnTo} replace state={{ customerName: customer?.name }} />;

  const requestCode = async (event) => {
    event?.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = registration
        ? await requestCustomerRegistrationCode({ email: email.trim(), name: name.trim() })
        : await requestCustomerLoginCode(email.trim());
      setCodeSent(true);
      setDevOtp(response?.data?.devOtp || "");
      setMessage(response?.message || "If the address can sign in, a verification code has been sent.");
    } catch (requestError) {
      setError(requestError?.message || "Could not send a sign-in code. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await verifyCustomerCode({ email: email.trim(), otp: otp.trim() });
      const auth = response?.data;
      if (!auth?.token || !auth?.user) throw new Error("The sign-in response was incomplete. Please request a new code.");
      loginCustomer(auth.token, auth.user);
      navigate(returnTo, { replace: true });
    } catch (verifyError) {
      setError(verifyError?.message || "That code could not be verified. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="min-h-[65vh] bg-slate-50 px-4 py-12 sm:py-16">
      <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-[#102a43] px-7 py-7 text-white sm:px-9">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-200">DummyTicketFast account</p>
          <h1 className="mt-2 text-2xl font-bold">{codeSent ? "Verify your email" : registration ? "Create your account" : "Welcome back"}</h1>
          <p className="mt-2 text-sm leading-6 text-blue-100">Use a secure email code to access your order history and documents.</p>
        </div>
        <div className="p-7 sm:p-9">
          {!codeSent ? (
            <form onSubmit={requestCode} className="space-y-4">
              {registration && <div>
                <label htmlFor="customer-name" className="mb-1.5 block text-sm font-semibold text-slate-700">Full name</label>
                <input id="customer-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required maxLength={80} className="w-full rounded-lg border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </div>}
              <div>
                <label htmlFor="customer-email" className="mb-1.5 block text-sm font-semibold text-slate-700">Email address</label>
                <input id="customer-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={254} className="w-full rounded-lg border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </div>
              {error && <AuthNotice tone="error">{error}</AuthNotice>}
              <button disabled={busy} className="w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white transition hover:bg-blue-700 disabled:opacity-60">{busy ? "Sending code…" : "Email me a sign-in code"}</button>
              <p className="text-center text-xs leading-5 text-slate-500">No password needed. We’ll email a one-time code to verify it’s you.</p>
              <p className="pt-1 text-center text-sm text-slate-600">
                {registration ? "Already have an account? " : "New to DummyTicketFast? "}
                <Link to={`${registration ? "/login" : "/register"}${location.search}`} className="font-semibold text-blue-700 hover:underline">{registration ? "Sign in" : "Create an account"}</Link>
              </p>
            </form>
          ) : (
            <form onSubmit={verifyCode} className="space-y-4">
              <p className="text-sm leading-6 text-slate-600">Enter the {6}-digit code sent to <strong className="break-all text-slate-900">{email}</strong>.</p>
              {message && <AuthNotice>{message}</AuthNotice>}
              {devOtp && <AuthNotice>Local development code: <strong className="ml-1 font-mono tracking-wider">{devOtp}</strong></AuthNotice>}
              <div>
                <label htmlFor="customer-otp" className="mb-1.5 block text-sm font-semibold text-slate-700">Verification code</label>
                <input id="customer-otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} required className="w-full rounded-lg border border-slate-300 px-3.5 py-3 text-center font-mono text-xl tracking-[.35em] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </div>
              {error && <AuthNotice tone="error">{error}</AuthNotice>}
              <button disabled={busy || otp.length !== 6} className="w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white transition hover:bg-blue-700 disabled:opacity-60">{busy ? "Verifying…" : "Verify and continue"}</button>
              <button type="button" disabled={busy} onClick={() => requestCode()} className="w-full py-1 text-sm font-semibold text-blue-700 hover:underline disabled:opacity-50">Resend code</button>
              <button type="button" disabled={busy} onClick={() => { setCodeSent(false); setOtp(""); setDevOtp(""); setMessage(""); setError(""); }} className="w-full py-2 text-sm font-semibold text-slate-600 hover:text-blue-700">Use a different email</button>
            </form>
          )}
          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500"><Link to="/" className="font-semibold text-blue-700 hover:underline">Back to DummyTicketFast</Link></div>
        </div>
      </div>
    </section>
  );
}

function AuthNotice({ children, tone = "info" }) {
  return <div className={`rounded-lg border px-3.5 py-3 text-sm ${tone === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-blue-100 bg-blue-50 text-blue-900"}`}>{children}</div>;
}

function AuthLoading() {
  return <div className="grid min-h-[60vh] place-items-center text-sm text-slate-500">Checking your account…</div>;
}
