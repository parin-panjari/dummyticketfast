import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { CurrencyProvider } from "@context/CurrencyContext";

export default function MainLayout() {
  return (
    <CurrencyProvider>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
    </CurrencyProvider>
  );
}
