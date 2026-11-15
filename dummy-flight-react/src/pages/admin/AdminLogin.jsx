import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAdminAuth } from "@context/AdminAuthContext";
import OtpInput from "@components/admin/OtpInput";
import Logo from "@components/common/Logo";

const FEATURES = [
  "Bookings, users & payments in one place",
  "Email-verified sign-in for every admin",
  "Multi-currency pricing controls",
];

export default function AdminLogin() {
  const { login, verifyOtp, resendOtp, isAuthenticated, loading: authLoading } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/admin";

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate, from]);

  const [step, setStep] = useState("credentials"); // "credentials" | "otp"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const applyOtpResponse = (data) => {
    setMaskedEmail(data?.email || "");
    if (data?.devOtp) {
      setDevOtp(data.devOtp);
      setOtp(data.devOtp);
    }
    setCooldown(30);
  };

  const handleCredentials = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      const data = await login({ email, password });
      applyOtpResponse(data);
      setStep("otp");
    } catch (err) {
      setError(err?.message || "Sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    if (otp.trim().length < 6) {
      setError("Enter the 6-digit code we sent to your email.");
      return;
    }
    setLoading(true);
    try {
      await verifyOtp({ email, otp: otp.trim() });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError("");
    setLoading(true);
    try {
      const data = await resendOtp(email);
      applyOtpResponse(data);
    } catch (err) {
      setError(err?.message || "Could not resend the code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-brand-950 lg:block">
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="relative flex h-full flex-col justify-between p-12">
          <div className="flex items-center gap-3">
            <Logo inverse />
            <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-200">
              Admin
            </span>
          </div>

          <div>
            <h2 className="text-4xl font-extrabold leading-[1.1] text-white">
              Run your whole
              <br />
              operation from here.
            </h2>
            <p className="mt-4 max-w-sm text-brand-200">
              A secure control center for your reservations business, with
              email-verified access on every sign-in.
            </p>
            <ul className="mt-8 space-y-3">
              {FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm text-brand-100">
                  <span className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-full bg-brand-500/30 text-brand-200">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
                      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.1 3.1 6.8-6.8a1 1 0 0 1 1.4 0z" clipRule="evenodd" />
                    </svg>
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-brand-300/70">© {new Date().getFullYear()} DummyTicketFast</p>
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">
          {/* Mobile brand */}
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <Logo />
          </div>

          {step === "credentials" ? (
            <>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="10" width="16" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
              </span>
              <h1 className="mt-5 text-2xl font-extrabold text-ink">Welcome back</h1>
              <p className="mt-2 text-sm text-ink-muted">
                Sign in to your admin account. We'll email you a verification
                code to continue.
              </p>

              <form onSubmit={handleCredentials} className="mt-8 space-y-4">
                <Field label="Email" type="email" value={email} onChange={setEmail} placeholder="you@dummyflight.com" icon="mail" />
                <div>
                  <span className="mb-1 block text-sm font-medium text-ink-soft">Password</span>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100">
                    <MailLockIcon name="lock" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-transparent py-2.5 text-sm text-ink placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="text-xs font-semibold text-ink-muted hover:text-brand-600"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {error && <ErrorNote>{error}</ErrorNote>}

                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading ? "Checking…" : "Continue"}
                </button>
              </form>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setStep("credentials");
                  setError("");
                  setOtp("");
                  setDevOtp("");
                }}
                className="mb-5 inline-flex items-center gap-1 text-sm font-medium text-ink-muted hover:text-ink"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
                Back
              </button>

              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
              </span>
              <h1 className="mt-5 text-2xl font-extrabold text-ink">Check your email</h1>
              <p className="mt-2 text-sm text-ink-muted">
                Enter the 6-digit code sent to{" "}
                <span className="font-semibold text-ink">{maskedEmail}</span>.
              </p>

              <form onSubmit={handleVerify} className="mt-8 space-y-5">
                <OtpInput value={otp} onChange={setOtp} length={6} autoFocus />

                {error && <ErrorNote>{error}</ErrorNote>}

                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading ? "Verifying…" : "Verify & sign in"}
                </button>

                <div className="flex items-center justify-center gap-1.5 text-sm">
                  <span className="text-ink-muted">Didn't get the code?</span>
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={cooldown > 0 || loading}
                    className="font-semibold text-brand-600 hover:text-brand-700 disabled:text-ink-muted"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend"}
                  </button>
                </div>
              </form>

              {devOtp && (
                <p className="mt-6 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  Dev mode (no SMTP configured): your code is{" "}
                  <span className="font-bold">{devOtp}</span>.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, type, value, onChange, placeholder, icon }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink-soft">{label}</span>
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100">
        <MailLockIcon name={icon} />
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent py-2.5 text-sm text-ink placeholder:text-slate-400 focus:outline-none"
        />
      </div>
    </label>
  );
}

function MailLockIcon({ name }) {
  const paths = {
    mail: "M3 7l9 6 9-6M3 5h18v14H3z",
    lock: "M6 10V8a6 6 0 1 1 12 0v2M5 10h14v10H5z",
  };
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 flex-shrink-0 text-ink-muted" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name] || paths.mail} />
    </svg>
  );
}

function ErrorNote({ children }) {
  return (
    <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
      <svg viewBox="0 0 24 24" className="h-4 w-4 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16h.01" />
      </svg>
      {children}
    </p>
  );
}
