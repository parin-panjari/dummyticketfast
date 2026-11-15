import { useCurrency, formatCurrencyAmount } from "@context/CurrencyContext";
import Hero from "./sections/Hero";
import LandingDetails from "./sections/LandingDetails";
import "./landing.css";

export default function Landing() {
  const { pricing, currency } = useCurrency();
  const oneWay = pricing?.products?.find((item) => item.key === "oneway");
  const price = oneWay && currency
    ? formatCurrencyAmount(oneWay.amount / (10 ** (currency.decimals ?? 2)), currency)
    : null;

  return (
    <>
      <Hero price={price} currency={currency} />
      <LandingDetails price={price} currencyCode={currency?.code} />
    </>
  );
}
