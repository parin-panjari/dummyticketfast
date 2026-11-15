import { Link } from "react-router-dom";

export default function Logo({ className = "", inverse = false, whiteText = false }) {
  return (
    <Link
      to="/"
      aria-label="DummyTicketFast home"
      className={`brand-logo-link ${inverse ? "inverse" : ""} ${whiteText ? "white-text-logo" : ""} ${className}`}
    >
      <img
        src="/dummy-ticket-fast-logo.webp"
        alt="DummyTicketFast Air Travel"
        className="brand-logo-image"
        width="240"
        height="80"
      />
      {whiteText && <img src="/dummy-ticket-fast-logo.webp" alt="" aria-hidden="true" className="brand-logo-white-wordmark" />}
    </Link>
  );
}
