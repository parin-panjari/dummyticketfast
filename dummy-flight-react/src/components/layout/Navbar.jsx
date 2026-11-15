import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Logo from "@components/common/Logo";
import VerifyBookingModal from "@components/common/VerifyBookingModal";
import { CURRENCY_MARKETS, useCurrency } from "@context/CurrencyContext";
import { useCustomerAuth } from "@context/CustomerAuthContext";
import { logoutCustomerSession } from "@services/customer";

const MAIN_LINKS = [
  { label: "Services", href: "/#services" },
  { label: "How it works", href: "/#how" },
];

const GUIDE_LINKS = [
  { label: "Schengen Visa Flight Requirements", href: "/guides/schengen-visa-flight-requirements/" },
  { label: "UK Visa Flight Requirements", href: "/guides/uk-visa-flight-requirements/" },
  { label: "US Visa Flight Requirements", href: "/guides/us-visa-flight-requirements/" },
  { label: "Canada Visa Flight Requirements", href: "/guides/canada-visa-flight-requirements/" },
  { label: "What Is Proof of Onward Travel?", href: "/guides/proof-of-onward-travel/" },
  { label: "Flight Itinerary vs Airline Ticket", href: "/guides/flight-itinerary-vs-airline-ticket/" },
  { label: "Understanding Airline PNR", href: "/guides/what-is-airline-pnr/" },
];

export default function Navbar() {
  const { currency, currencies, loading, selectCurrency } = useCurrency();
  const { customer, isAuthenticated, logoutCustomer } = useCustomerAuth();
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [guidesOpen, setGuidesOpen] = useState(false);
  const [mobileGuidesOpen, setMobileGuidesOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const currencyRef = useRef(null);
  const guidesRef = useRef(null);
  const accountRef = useRef(null);
  const closeMenu = () => setMobileOpen(false);
  const handleLogout = async () => {
    const token = localStorage.getItem("df_customer_token");
    logoutCustomer();
    if (token) logoutCustomerSession(token).catch(() => {});
    setAccountOpen(false);
    closeMenu();
  };

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!currencyRef.current?.contains(event.target)) setCurrencyOpen(false);
      if (!guidesRef.current?.contains(event.target)) setGuidesOpen(false);
      if (!accountRef.current?.contains(event.target)) setAccountOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setCurrencyOpen(false);
        setGuidesOpen(false);
        setMobileGuidesOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <>
      <header className="site-header sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur fast-home-nav">
        <nav className="container-px flex h-16 items-center justify-between gap-2 sm:gap-4">
          <Logo className="fast-header-logo" />

          <div className="fast-nav-links" aria-label="Main navigation">
            {MAIN_LINKS.map((item) => <a key={item.label} href={item.href}>{item.label}</a>)}
            <div className={`fast-guides-menu${guidesOpen ? " is-open" : ""}`} ref={guidesRef}>
              <button type="button" className="fast-guides-trigger" aria-haspopup="true" aria-expanded={guidesOpen} onClick={() => setGuidesOpen((open) => !open)}>
                Travel Guides <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
              </button>
              <div className="fast-guides-dropdown" aria-label="Travel guides">
                <a className="fast-guides-all" href="/guides/" onClick={() => setGuidesOpen(false)}>Explore all guides <span aria-hidden="true">→</span></a>
                {GUIDE_LINKS.map((item) => <a key={item.href} href={item.href} onClick={() => setGuidesOpen(false)}>{item.label}</a>)}
              </div>
            </div>
            {isAuthenticated ? (
              <div className="fast-account-wrap" ref={accountRef}>
                <button type="button" className="fast-account-trigger" aria-haspopup="menu" aria-expanded={accountOpen} onClick={() => setAccountOpen((open) => !open)}>
                  <span className="fast-account-name">{customer?.name || "My account"}</span>
                  <svg className="fast-account-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
                </button>
                {accountOpen && <div className="fast-account-dropdown" role="menu" aria-label="Account menu">
                  <Link role="menuitem" to="/account" onClick={() => setAccountOpen(false)}>My account</Link>
                  <Link role="menuitem" to="/my-bookings" onClick={() => setAccountOpen(false)}>Order history</Link>
                  <button role="menuitem" type="button" onClick={handleLogout}>Sign out</button>
                </div>}
              </div>
            ) : <Link to="/login" className="fast-nav-cta">Login</Link>}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className={`fast-currency-wrap ${currencyOpen ? "is-open" : ""}`} ref={currencyRef}>
              <button
                type="button"
                className="fast-currency-trigger"
                aria-label={`Display currency: ${currency?.code || "Choose currency"}`}
                aria-haspopup="listbox"
                aria-expanded={currencyOpen}
                disabled={loading || !currency}
                onClick={() => setCurrencyOpen((open) => !open)}
              >
                <span aria-hidden="true" className="fast-currency-flag">
                  {CURRENCY_MARKETS.find((item) => item.code === currency?.code)?.flag || "🌐"}
                </span>
                <span className="fast-currency-current"><strong>{currency?.code || "Currency"}</strong><span>{currency?.symbol || ""}</span></span>
                <svg className="fast-currency-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
              </button>
              {currencyOpen && (
                <div className="fast-currency-menu" role="listbox" aria-label="Choose display currency">
                  <p className="fast-currency-menu-label">Display currency</p>
                  {currencies.map((item) => {
                    const market = CURRENCY_MARKETS.find((entry) => entry.code === item.code);
                    const selected = item.code === currency?.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        className={`fast-currency-option ${selected ? "is-selected" : ""}`}
                        onClick={() => {
                          setCurrencyOpen(false);
                          if (!selected) selectCurrency(item.code).catch(() => {});
                        }}
                      >
                        <span className="fast-currency-option-flag" aria-hidden="true">{market?.flag || "🌐"}</span>
                        <span className="fast-currency-option-copy"><strong>{item.code}</strong><small>{market?.label || item.code}</small></span>
                        <span className="fast-currency-option-symbol">{item.symbol}</span>
                        {selected && <svg className="fast-currency-check" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10 4 4 8-8" /></svg>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsVerifyOpen(true)}
              aria-label="Verify booking"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#102a43] px-3 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0a1e33] sm:px-4"
            >
              <VerifyIcon /><span className="hidden sm:inline">Verify booking</span>
            </button>
            <button
              type="button"
              className="fast-mobile-menu-toggle"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </nav>
        {mobileOpen && (
          <div className="fast-mobile-nav">
            {MAIN_LINKS.map((item) => <a key={item.label} href={item.href} onClick={closeMenu}>{item.label}</a>)}
          <button type="button" className="fast-mobile-guides-trigger" aria-expanded={mobileGuidesOpen} onClick={() => setMobileGuidesOpen((open) => !open)}>
            Travel Guides <span aria-hidden="true">{mobileGuidesOpen ? "−" : "+"}</span>
          </button>
          {mobileGuidesOpen && <div className="fast-mobile-guides-list">
            <a href="/guides/" onClick={closeMenu}>Explore all guides</a>
            {GUIDE_LINKS.map((item) => <a key={item.href} href={item.href} onClick={closeMenu}>{item.label}</a>)}
          </div>}
            {isAuthenticated ? (
              <>
                <Link to="/account" onClick={closeMenu}>My account</Link>
                <Link to="/my-bookings" onClick={closeMenu}>Order history</Link>
                <button type="button" onClick={handleLogout}>Sign out</button>
              </>
            ) : <Link to="/login" onClick={closeMenu}>Login</Link>}
            <button type="button" onClick={() => { closeMenu(); setIsVerifyOpen(true); }}>Verify booking</button>
          </div>
        )}
      </header>

      <VerifyBookingModal open={isVerifyOpen} onClose={() => setIsVerifyOpen(false)} />
    </>
  );
}

function VerifyIcon() {
  return <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 12 2 2 4-4m5.6-4A12 12 0 0 1 12 3a12 12 0 0 1-8.6 3A12 12 0 0 0 3 9c0 5.6 3.8 10.3 9 11.6 5.2-1.3 9-6 9-11.6 0-1-.1-2-.4-3z" /></svg>;
}

function MenuIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18M3 17h18" /></svg>;
}

function CloseIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>;
}
