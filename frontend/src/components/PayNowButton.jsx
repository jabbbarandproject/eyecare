import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { LuCreditCard, LuLoaderCircle } from "react-icons/lu";
import { paymentsApi } from "../api/payments.api";
import { getErrorMessage } from "../api/axiosClient";
import { openPaddleCheckout } from "../lib/paddle";

/**
 * Opens the Paddle checkout for an unpaid card order.
 * Pass `transactionId` when the API just created one (straight after
 * checkout); otherwise the button asks the API for one first.
 */
export default function PayNowButton({
  orderNumber,
  email,
  transactionId,
  autoOpen = false,
  onPaid,
  className = "btn btn-accent",
  children = "Pay Now",
}) {
  const [busy, setBusy] = useState(false);
  const autoOpened = useRef(false);

  async function pay(knownTransactionId) {
    setBusy(true);
    try {
      let id = knownTransactionId;
      if (!id) {
        const payment = await paymentsApi.startOrderPayment(orderNumber, email);
        id = payment.transactionId;
      }
      await openPaddleCheckout({
        transactionId: id,
        email,
        onCompleted: () => {
          setBusy(false);
          toast.success("Payment received — thank you!");
          onPaid?.();
        },
        onClosed: () => setBusy(false),
      });
    } catch (error) {
      setBusy(false);
      if (error?.status === 409) {
        // Already paid (the API just recorded it): refresh the page's view.
        toast.success("This order is already paid.");
        onPaid?.();
        return;
      }
      toast.error(getErrorMessage(error, error?.message || "Could not open the payment form."));
    }
  }

  useEffect(() => {
    if (!autoOpen || autoOpened.current) return;
    autoOpened.current = true;
    pay(transactionId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen]);

  return (
    <button type="button" className={className} onClick={() => pay(null)} disabled={busy}>
      {busy ? <LuLoaderCircle aria-hidden="true" className="spin" /> : <LuCreditCard aria-hidden="true" />}
      {busy ? "Opening secure payment…" : children}
    </button>
  );
}
