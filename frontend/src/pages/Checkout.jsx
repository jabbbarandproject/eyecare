import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { LuBanknote, LuCreditCard, LuLock, LuShieldCheck } from "react-icons/lu";
import { useCartStore } from "../store/useCartStore";
import { useSettingsStore } from "../store/useSettingsStore";
import { useOrdersStore } from "../store/useOrdersStore";
import { ordersApi } from "../api/orders.api";
import { getErrorMessage, getFieldErrors } from "../api/axiosClient";
import { normalizeOrder } from "../lib/adapters";
import { getPaddleConfig, openPaddleCheckout } from "../lib/paddle";
import { paymentsApi } from "../api/payments.api";
import { formatPrice } from "../utils/format";
import { IMAGE_SIZES, imageUrl } from "../lib/image";
import styles from "./Checkout.module.css";

const initialForm = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  zip: "",
  country: "United States",
  notes: "",
  paymentMethod: "card",
};

export default function Checkout() {
  const items = useCartStore((s) => s.items);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getDiscount = useCartStore((s) => s.getDiscount);
  const getShipping = useCartStore((s) => s.getShipping);
  const getTax = useCartStore((s) => s.getTax);
  const getTotal = useCartStore((s) => s.getTotal);
  const paymentSettings = useSettingsStore((s) => s.settings.payment);
  const promoCode = useCartStore((s) => s.promoCode);
  const clearCart = useCartStore((s) => s.clearCart);
  const addOrder = useOrdersStore((s) => s.addOrder);
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  // null while loading; card checkout needs Paddle configured on the API.
  const [paddleEnabled, setPaddleEnabled] = useState(null);

  useEffect(() => {
    let active = true;
    getPaddleConfig().then((config) => {
      if (active) setPaddleEnabled(Boolean(config.enabled));
    });
    return () => {
      active = false;
    };
  }, []);

  // Only offer the payment methods enabled in Admin → Settings (and, for
  // cards, only when Paddle is set up).
  const enabledMethods = [
    paymentSettings.cardEnabled !== false && paddleEnabled ? "card" : null,
    paymentSettings.codEnabled !== false ? "cod" : null,
  ].filter(Boolean);
  const paymentMethod = enabledMethods.includes(form.paymentMethod)
    ? form.paymentMethod
    : enabledMethods[0] ?? null;

  if (items.length === 0) {
    return (
      <div className="page section">
        <div className="container">
          <div className="card" style={{ maxWidth: 480, margin: "0 auto", padding: "var(--sp-8)", textAlign: "center" }}>
            <h2 style={{ marginBottom: "var(--sp-3)" }}>Nothing to check out</h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: "var(--sp-5)" }}>Your cart is empty.</p>
            <Link to="/shop" className="btn btn-primary">Shop Eyewear</Link>
          </div>
        </div>
      </div>
    );
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: null }));
  }

  function validate() {
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = "Full name is required.";
    if (!form.email.trim()) errs.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Enter a valid email address.";
    const phoneDigits = form.phone.replace(/\D/g, "");
    if (!phoneDigits || phoneDigits.length < 10) errs.phone = "Enter a valid phone number.";
    if (!form.address.trim()) errs.address = "Shipping address is required.";
    if (!form.city.trim()) errs.city = "City is required.";
    if (form.zip.trim() && !/^[A-Za-z0-9 -]{3,10}$/.test(form.zip.trim())) {
      errs.zip = "Enter a valid ZIP/postal code.";
    }
    if (form.notes.length > 1000) errs.notes = "Notes must be 1000 characters or fewer.";


    return errs;
  }

  /** Opens Paddle for a freshly created card order and waits for the outcome. */
  async function payWithPaddle(order, transactionId) {
    const email = form.email.trim();

    async function abandon(message) {
      // Not paid: remove the unpaid order (stock goes back) and keep the cart.
      try {
        await paymentsApi.releaseOrder(order.orderNumber, email);
      } catch (releaseError) {
        // Already paid after all? Then it is a success, not an abandon.
        if (releaseError?.status === 409) {
          addOrder({ ...order, paymentStatus: "PAID", status: "CONFIRMED" });
          clearCart();
          navigate("/order-confirmation", { state: { orderId: order.id } });
          return;
        }
      }
      setSubmitting(false);
      toast.error(message);
    }

    try {
      await openPaddleCheckout({
        transactionId,
        email,
        onCompleted: () => {
          addOrder({ ...order, paymentStatus: "PAID", status: "CONFIRMED" });
          clearCart();
          toast.success("Payment received — thank you!");
          navigate("/order-confirmation", { state: { orderId: order.id } });
        },
        onClosed: () => abandon("Payment was not completed, so no order was placed. Your cart is still here."),
      });
    } catch (error) {
      await abandon(getErrorMessage(error, "Could not open the payment form. Please try again."));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!paymentMethod) {
      toast.error("Choose a payment method to continue.");
      return;
    }
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);
    // While Paddle's form is open the button stays disabled; payWithPaddle resets it.
    let paymentInProgress = false;

    try {
      const order = await ordersApi.create({
        items: items.map((item) => ({ productId: item.id, qty: item.qty })),
        shippingAddress: {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          zip: form.zip.trim() || undefined,
          country: form.country,
        },
        notes: form.notes.trim() || undefined,
        paymentMethod,
        promoCode: promoCode || undefined,
      });

      const normalized = normalizeOrder(order);

      if (order.payment?.provider === "paddle") {
        // Card order: take payment first. The thank-you page only appears once
        // Paddle confirms the payment; closing the form brings the shopper back here.
        paymentInProgress = true;
        await payWithPaddle(normalized, order.payment.transactionId);
        return;
      }

      addOrder(normalized);
      clearCart();
      toast.success("Order placed successfully!");
      navigate("/order-confirmation", { state: { orderId: normalized.id } });
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors((current) => ({ ...current, ...fieldErrors }));
      }
      toast.error(getErrorMessage(error, "Could not place your order."));
    } finally {
      if (!paymentInProgress) setSubmitting(false);
    }
  }

  const subtotal = getSubtotal();
  const discount = getDiscount();
  const shippingCost = getShipping();
  const tax = getTax();
  const total = getTotal();

  return (
    <div className="page section">
      <div className="container">
        <header className="page-header">
          <h1>Checkout</h1>
          <p>No account needed — just tell us who you are and where to deliver.</p>
        </header>
        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.layout}>
            <div>
              <div className={`card ${styles.formSection}`}>
                <h3><span className={styles.stepBadge}>1</span> Shipping &amp; contact</h3>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="fullName">Full Name *</label>
                    <input id="fullName" value={form.fullName} onChange={(e) => update("fullName", e.target.value)} className={errors.fullName ? "has-error" : ""} />
                    {errors.fullName && <p className="field-error">{errors.fullName}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="phone">Phone *</label>
                    <input id="phone" type="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} className={errors.phone ? "has-error" : ""} placeholder="(555) 123-4567" />
                    {errors.phone && <p className="field-error">{errors.phone}</p>}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="email">Email *</label>
                  <input id="email" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} className={errors.email ? "has-error" : ""} />
                  {errors.email && <p className="field-error">{errors.email}</p>}
                </div>
                <div className="field">
                  <label htmlFor="address">Shipping Address *</label>
                  <input id="address" value={form.address} onChange={(e) => update("address", e.target.value)} className={errors.address ? "has-error" : ""} placeholder="123 Main St, Apt 4B" />
                  {errors.address && <p className="field-error">{errors.address}</p>}
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="city">City *</label>
                    <input id="city" value={form.city} onChange={(e) => update("city", e.target.value)} className={errors.city ? "has-error" : ""} />
                    {errors.city && <p className="field-error">{errors.city}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="zip">ZIP / Postal Code</label>
                    <input id="zip" value={form.zip} onChange={(e) => update("zip", e.target.value)} className={errors.zip ? "has-error" : ""} placeholder="94920" />
                    {errors.zip && <p className="field-error">{errors.zip}</p>}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="country">Country</label>
                  <select id="country" value={form.country} onChange={(e) => update("country", e.target.value)}>
                    <option>United States</option>
                    <option>Canada</option>
                    <option>United Kingdom</option>
                    <option>Australia</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="notes">Additional information (optional)</label>
                  <textarea
                    id="notes"
                    rows={3}
                    maxLength={1000}
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                    className={errors.notes ? "has-error" : ""}
                    placeholder="Delivery instructions, landmark, preferred delivery time…"
                  />
                  {errors.notes && <p className="field-error">{errors.notes}</p>}
                </div>
              </div>

              <div className={`card ${styles.formSection}`}>
                <h3><span className={styles.stepBadge}>2</span> Payment method</h3>
                <div className={styles.paymentOptions}>
                  {enabledMethods.includes("card") && (
                  <label className={`${styles.paymentOption} ${paymentMethod === "card" ? styles.active : ""}`}>
                    <input type="radio" name="paymentMethod" value="card" checked={paymentMethod === "card"} onChange={() => update("paymentMethod", "card")} />
                    <span className={styles.paymentIcon} aria-hidden="true"><LuCreditCard /></span>
                    <span className={styles.paymentText}>
                      <strong>Credit / Debit Card</strong>
                      <small>Secure checkout by Paddle</small>
                    </span>
                  </label>
                  )}
                  {enabledMethods.includes("cod") && (
                  <label className={`${styles.paymentOption} ${paymentMethod === "cod" ? styles.active : ""}`}>
                    <input type="radio" name="paymentMethod" value="cod" checked={paymentMethod === "cod"} onChange={() => update("paymentMethod", "cod")} />
                    <span className={styles.paymentIcon} aria-hidden="true"><LuBanknote /></span>
                    <span className={styles.paymentText}>
                      <strong>Cash on Delivery</strong>
                      <small>Pay when it arrives</small>
                    </span>
                  </label>
                  )}
                </div>

                {paymentMethod === "card" ? (
                  <p className={styles.codNote}>
                    <LuLock aria-hidden="true" />
                    <span>
                      After you place the order, a secure payment form from our payment partner Paddle opens.
                      Your card details never touch our servers.
                    </span>
                  </p>
                ) : paymentMethod === "cod" ? (
                  <p className={styles.codNote}>
                    <LuBanknote aria-hidden="true" />
                    <span>Pay with cash when your order arrives. Please have the exact amount ready: <strong>{formatPrice(total)}</strong>.</span>
                  </p>
                ) : paddleEnabled === null ? (
                  <p className={styles.codNote}>Loading payment options…</p>
                ) : (
                  <p className={styles.codNote}>Online ordering is paused right now. Please contact us to place an order.</p>
                )}
              </div>
            </div>

            <aside className={`card ${styles.summaryCard}`}>
              <h3>Order Summary</h3>
              {items.map((item) => (
                <div key={item.id} className={styles.miniItem}>
                  <img src={imageUrl(item.image, IMAGE_SIZES.miniThumb)} alt={item.name} />
                  <div>
                    <span className={styles.miniName}>{item.name}</span>
                    <span className={styles.qty}>Qty {item.qty}</span>
                  </div>
                  <span>{formatPrice(item.price * item.qty)}</span>
                </div>
              ))}
              <div className={styles.summaryRow}>
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className={`${styles.summaryRow} ${styles.discount}`}>
                  <span>Discount ({promoCode})</span>
                  <span>−{formatPrice(discount)}</span>
                </div>
              )}
              <div className={styles.summaryRow}>
                <span>Shipping</span>
                <span>{shippingCost === 0 ? "Free" : formatPrice(shippingCost)}</span>
              </div>
              {tax > 0 && (
                <div className={styles.summaryRow}>
                  <span>Tax</span>
                  <span>{formatPrice(tax)}</span>
                </div>
              )}
              <div className={`${styles.summaryRow} ${styles.total}`}>
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
              <button type="submit" className={`btn btn-accent btn-block btn-lg ${styles.placeBtn}`} disabled={submitting || !paymentMethod}>
                <LuLock aria-hidden="true" />
                {submitting
                  ? "Placing your order…"
                  : paymentMethod === "card"
                    ? `Continue to Payment · ${formatPrice(total)}`
                    : `Place Order · ${formatPrice(total)}`}
              </button>
              <p className={styles.secureNote}>
                <LuShieldCheck aria-hidden="true" />
                Your details are only used to deliver this order.
              </p>
            </aside>
          </div>
        </form>
      </div>
    </div>
  );
}
