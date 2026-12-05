import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { LuBanknote, LuCreditCard, LuLock, LuShieldCheck } from "react-icons/lu";
import { useCartStore } from "../store/useCartStore";
import { useSettingsStore } from "../store/useSettingsStore";
import { useOrdersStore } from "../store/useOrdersStore";
import { ordersApi } from "../api/orders.api";
import { getErrorMessage, getFieldErrors } from "../api/axiosClient";
import { normalizeOrder } from "../lib/adapters";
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
  cardNumber: "",
  cardName: "",
  expiry: "",
  cvv: "",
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

  // Only offer the payment methods enabled in Admin → Settings.
  const enabledMethods = [
    paymentSettings.cardEnabled !== false ? "card" : null,
    paymentSettings.codEnabled !== false ? "cod" : null,
  ].filter(Boolean);
  const paymentMethod = enabledMethods.includes(form.paymentMethod)
    ? form.paymentMethod
    : enabledMethods[0] ?? form.paymentMethod;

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

  function formatCardNumberInput(value) {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(.{4})/g, "$1 ").trim();
  }

  function formatExpiryInput(value) {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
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

    if (paymentMethod === "card") {
      const cardDigits = form.cardNumber.replace(/\D/g, "");
      if (cardDigits.length !== 16) errs.cardNumber = "Card number must be 16 digits.";
      if (!form.cardName.trim()) errs.cardName = "Name on card is required.";
      if (!/^\d{2}\/\d{2}$/.test(form.expiry.trim())) {
        errs.expiry = "Use MM/YY format.";
      } else {
        const [mm, yy] = form.expiry.split("/").map(Number);
        if (mm < 1 || mm > 12) errs.expiry = "Enter a valid month (01–12).";
        else {
          const now = new Date();
          const currentYY = now.getFullYear() % 100;
          const currentMM = now.getMonth() + 1;
          if (yy < currentYY || (yy === currentYY && mm < currentMM)) {
            errs.expiry = "Card has expired.";
          }
        }
      }
      if (!/^\d{3,4}$/.test(form.cvv.trim())) errs.cvv = "CVV must be 3–4 digits.";
    }

    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);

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
      setSubmitting(false);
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
                      <small>Visa, Mastercard, Amex</small>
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
                  <>
                    <div className="field">
                      <label htmlFor="cardName">Name on Card *</label>
                      <input id="cardName" value={form.cardName} onChange={(e) => update("cardName", e.target.value)} className={errors.cardName ? "has-error" : ""} />
                      {errors.cardName && <p className="field-error">{errors.cardName}</p>}
                    </div>
                    <div className="field">
                      <label htmlFor="cardNumber">Card Number *</label>
                      <input
                        id="cardNumber"
                        value={form.cardNumber}
                        onChange={(e) => update("cardNumber", formatCardNumberInput(e.target.value))}
                        className={errors.cardNumber ? "has-error" : ""}
                        placeholder="1234 5678 9012 3456"
                        inputMode="numeric"
                      />
                      {errors.cardNumber && <p className="field-error">{errors.cardNumber}</p>}
                    </div>
                    <div className={styles.cardFieldsRow}>
                      <div className="field">
                        <label htmlFor="expiry">Expiry (MM/YY) *</label>
                        <input
                          id="expiry"
                          value={form.expiry}
                          onChange={(e) => update("expiry", formatExpiryInput(e.target.value))}
                          className={errors.expiry ? "has-error" : ""}
                          placeholder="08/27"
                          inputMode="numeric"
                        />
                        {errors.expiry && <p className="field-error">{errors.expiry}</p>}
                      </div>
                      <div className="field">
                        <label htmlFor="cvv">CVV *</label>
                        <input
                          id="cvv"
                          value={form.cvv}
                          onChange={(e) => update("cvv", e.target.value.replace(/\D/g, "").slice(0, 4))}
                          className={errors.cvv ? "has-error" : ""}
                          placeholder="123"
                          inputMode="numeric"
                        />
                        {errors.cvv && <p className="field-error">{errors.cvv}</p>}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className={styles.codNote}>
                    <LuBanknote aria-hidden="true" />
                    <span>Pay with cash when your order arrives. Please have the exact amount ready: <strong>{formatPrice(total)}</strong>.</span>
                  </p>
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
              <button type="submit" className={`btn btn-accent btn-block btn-lg ${styles.placeBtn}`} disabled={submitting}>
                <LuLock aria-hidden="true" />
                {submitting ? "Placing your order…" : `Place Order · ${formatPrice(total)}`}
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
