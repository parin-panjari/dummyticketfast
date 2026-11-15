import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  adminLogin,
  verifyAdminOtp,
  resendAdminOtp,
  getAdminMe,
} from "@services/admin";

const AdminAuthContext = createContext(null);
const TOKEN_KEY = "df_token";

/**
 * Token-only admin authentication.
 *
 * Security architecture:
 * 1. ONLY the JWT token is persisted in localStorage ("df_token") so authenticated
 *    requests can be authorized via the Axios Bearer interceptor.
 * 2. Sensitive admin profile data (name, email, role, id) is NEVER persisted in
 *    localStorage. It is kept strictly in-memory (state).
 * 3. On page load / refresh, if a token exists, the profile is loaded into memory
 *    via GET /api/admin/me. If the token is invalid or expired (401), it is cleared.
 * 4. Any legacy "df_admin" key is purged from storage immediately.
 */
export function AdminAuthProvider({ children }) {
  // Purge any legacy df_admin object from localStorage immediately
  try {
    localStorage.removeItem("df_admin");
  } catch {
    /* ignore storage errors */
  }

  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) || null;
    } catch {
      return null;
    }
  });

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!token);

  // Validate existing token on initial load and load fresh admin profile into memory
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;
    getAdminMe()
      .then((res) => {
        if (active && res?.data?.admin) {
          setUser(res.data.admin);
        }
      })
      .catch((err) => {
        if (active) {
          if (err?.status === 401) {
            try {
              localStorage.removeItem(TOKEN_KEY);
              localStorage.removeItem("df_admin");
            } catch {
              /* ignore */
            }
            setToken(null);
            setUser(null);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  // Step 1 — credentials login (returns { otpRequired, email (masked), devOtp? })
  const login = async ({ email, password }) => {
    const res = await adminLogin(email, password);
    return res.data;
  };

  // Step 2 — verify OTP: store ONLY token in localStorage; keep admin profile in memory
  const verifyOtp = async ({ email, otp }) => {
    const res = await verifyAdminOtp(email, otp);
    const { token: receivedToken, admin } = res.data;

    try {
      localStorage.setItem(TOKEN_KEY, receivedToken);
      localStorage.removeItem("df_admin");
    } catch {
      /* ignore storage errors */
    }

    setToken(receivedToken);
    setUser(admin);
    return admin;
  };

  const resendOtp = async (email) => {
    const res = await resendAdminOtp(email);
    return res.data;
  };

  const logout = () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem("df_admin");
    } catch {
      /* ignore */
    }
    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      auth: token ? { token, user } : null,
      isAuthenticated: !!token,
      login,
      verifyOtp,
      resendOtp,
      logout,
    }),
    [token, user, loading]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
}
