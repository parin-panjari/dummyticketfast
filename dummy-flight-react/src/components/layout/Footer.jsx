import { Link } from "react-router-dom";
import Logo from "@components/common/Logo";

const columns = [
  { title: "Services", items: [{ label: "Search flights", to: "/#flight-search" }, { label: "Hotel search · coming soon", href: "/#services" }] },
  { title: "Resources", items: [{ label: "How it works", href: "/#how" }, { label: "Travel guides", to: "/guides/" }, { label: "FAQs", href: "/#faq" }] },
  { title: "Your booking", items: [{ label: "Look up an order", to: "/verify-booking" }] },
  { title: "Company", items: [{ label: "About us", to: "/about-us/" }, { label: "Contact us", to: "/contact-us/" }] },
  { title: "Legal", items: [{ label: "Terms & Conditions", to: "/terms-and-conditions/" }, { label: "Privacy Policy", to: "/privacy-policy/" }, { label: "Refund policy", to: "/refund-policy/" }] },
];

export default function Footer() {
  return (
    <footer className="fast-footer">
      <div className="fast-container">
        <div className="fast-footer-grid">
          <div className="fast-footer-brand">
            <Logo whiteText />
            <p>Flight search and travel planning for visa applicants. Search results are options; this version does not create an airline-held reservation or issue an airline PNR.</p>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <h3>{column.title}</h3>
              <ul>{column.items.map((item) => (
                <li key={item.label}>{item.to ? <Link to={item.to}>{item.label}</Link> : <a href={item.href}>{item.label}</a>}</li>
              ))}</ul>
            </div>
          ))}
        </div>
        <p className="fast-footer-disclaimer">
          <strong>Disclaimer:</strong> This service provides a flight or hotel itinerary with booking details; it is not a fully paid airline ticket or hotel booking. Reservation availability, PNR status, and verification are subject to airline systems and the validity of the reservation. Verification cannot be guaranteed in all cases.
        </p>
        <div className="fast-footer-bottom">
          <span>© {new Date().getFullYear()} DummyTicketFast. All rights reserved.</span>
          <span>For travellers planning trips from India.</span>
        </div>
      </div>
    </footer>
  );
}
