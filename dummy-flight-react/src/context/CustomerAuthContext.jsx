import React, { createContext, useContext, useEffect, useState } from "react";
import { getCustomerMe } from "@services/customer";

const TOKEN_KEY = "df_customer_token";

const CustomerAuthContext = createContext({
  customer: null,
  token: null,
  loading: true,
  isAuthenticated: false,
  loginCustomer: () => {},
  logoutCustomer: () => {},
});

export const CustomerAuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(!!token);

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      setLoading(false);
      setCustomer(null);
      return;
    }

    let active = true;
    getCustomerMe()
      .then((res) => {
        if (!active) return;
        if (res?.data) {
          setCustomer(res.data);
          setToken(storedToken);
        } else {
          // Token invalid or inactive
          localStorage.removeItem(TOKEN_KEY);
          setCustomer(null);
          setToken(null);
        }
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem(TOKEN_KEY);
        setCustomer(null);
        setToken(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const loginCustomer = (newToken, customerData) => {
    if (newToken) {
      localStorage.setItem(TOKEN_KEY, newToken);
      setToken(newToken);
    }
    if (customerData) {
      setCustomer(customerData);
    }
  };

  const logoutCustomer = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setCustomer(null);
  };

  const value = {
    customer,
    token,
    loading,
    isAuthenticated: !!customer,
    loginCustomer,
    logoutCustomer,
  };

  return (
    <CustomerAuthContext.Provider value={value}>
      {children}
    </CustomerAuthContext.Provider>
  );
};

export const useCustomerAuth = () => useContext(CustomerAuthContext);
export default CustomerAuthContext;
