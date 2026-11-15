import React from "react";
import StripeWrapper from "@components/stripe/StripeWrapper";

/**
 * StripePaymentModal
 *
 * Bridge component providing compatibility for `open`/`onSuccess` props
 * while delegating to the unified Dahrtours-style `StripeWrapper`.
 */
export default function StripePaymentModal({
  open,
  show,
  onClose,
  reviewId,
  totalPrice,
  currency = "USD",
  passengers = [],
  contact = {},
  onSuccess,
  onPaymentSuccess,
}) {
  const isShow = open !== undefined ? open : show;
  const handleSuccess = onSuccess || onPaymentSuccess;

  return (
    <StripeWrapper
      show={!!isShow}
      setShow={(val) => {
        if (!val && onClose) onClose();
      }}
      reviewId={reviewId}
      totalPrice={totalPrice}
      currency={currency}
      passengers={passengers}
      contact={contact}
      onPaymentSuccess={handleSuccess}
      onClose={onClose}
    />
  );
}
