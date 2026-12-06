import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LuCalendarDays, LuGlasses, LuMessageSquare, LuPackage, LuSearch } from "react-icons/lu";
import { ordersApi } from "../api/orders.api";
import { appointmentsApi } from "../api/appointments.api";
import { getErrorMessage } from "../api/axiosClient";
import { formatPrice, formatTime } from "../utils/format";
import { IMAGE_SIZES, imageUrl } from "../lib/image";
import PayNowButton from "../components/PayNowButton";
import styles from "./Track.module.css";

const ORDER_STATUS = {
  PENDING: "Order received",
  CONFIRMED: "Confirmed",
  PROCESSING: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

const ORDER_STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

const APPOINTMENT_STATUS = {
  REQUESTED: "Requested — awaiting confirmation",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "Missed",
};

const PAYMENT_STATUS = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

function formatDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Appointment dates are calendar dates stored at UTC midnight. */
function formatVisitDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function errorMessage(error, kind) {
  if (error?.status === 404) {
    return `We couldn't find that ${kind}. Check the number and use the email you entered when placing it.`;
  }
  return getErrorMessage(error);
}

export default function Track() {
  const [params] = useSearchParams();
  const initialType = params.get("appointment") || params.get("type") === "appointment" ? "appointment" : "order";

  const [type, setType] = useState(initialType);
  const [reference, setReference] = useState(params.get("order") || params.get("appointment") || "");
  const [email, setEmail] = useState(params.get("email") || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const autoSubmitted = useRef(false);

  async function lookup(kind, ref, mail, { quiet = false } = {}) {
    const cleanRef = ref.trim();
    const cleanEmail = mail.trim();
    if (!cleanRef || !cleanEmail) {
      setError("Enter both the number and your email address.");
      return;
    }

    if (!quiet) {
      setLoading(true);
      setResult(null);
    }
    setError("");
    try {
      const data =
        kind === "order"
          ? await ordersApi.track(cleanRef, cleanEmail)
          : await appointmentsApi.track(cleanRef, cleanEmail);
      setResult({ kind, data });
    } catch (requestError) {
      setError(errorMessage(requestError, kind));
    } finally {
      setLoading(false);
    }
  }

  // Links from the confirmation pages carry the number and email: look it up straight away.
  useEffect(() => {
    if (autoSubmitted.current) return;
    autoSubmitted.current = true;
    if (reference && email) lookup(type, reference, email);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function switchType(next) {
    if (next === type) return;
    setType(next);
    setReference("");
    setError("");
    setResult(null);
  }

  function handleSubmit(event) {
    event.preventDefault();
    lookup(type, reference, email);
  }

  return (
    <div className="page section">
      <div className="container">
        <div className={styles.wrap}>
          <div className="section-head">
            <span className="eyebrow">Track</span>
            <h1>Track your order or appointment</h1>
            <p>Use the number from your confirmation and the email you entered.</p>
          </div>

          <form className={`card ${styles.form}`} onSubmit={handleSubmit} noValidate>
            <div className={styles.tabs} role="tablist" aria-label="What to track">
              <button
                type="button"
                role="tab"
                aria-selected={type === "order"}
                className={type === "order" ? styles.tabActive : styles.tab}
                onClick={() => switchType("order")}
              >
                <LuPackage aria-hidden="true" />
                Order
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={type === "appointment"}
                className={type === "appointment" ? styles.tabActive : styles.tab}
                onClick={() => switchType("appointment")}
              >
                <LuCalendarDays aria-hidden="true" />
                Appointment
              </button>
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="track-reference">
                  {type === "order" ? "Order number" : "Confirmation number"}
                </label>
                <input
                  id="track-reference"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder={type === "order" ? "e.g. LUM-XXXXXXXX" : "e.g. APT-XXXXXXX"}
                  autoComplete="off"
                />
              </div>
              <div className="field">
                <label htmlFor="track-email">Email</label>
                <input
                  id="track-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
            </div>

            {error ? <p className="field-error" role="alert">{error}</p> : null}

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              <LuSearch aria-hidden="true" />
              {loading ? "Looking it up…" : type === "order" ? "Track order" : "Find appointment"}
            </button>
          </form>

          {result?.kind === "order" ? (
            <OrderResult
              order={result.data}
              email={email.trim()}
              onPaid={() => {
                // Give the Paddle webhook a moment to land, then refresh.
                window.setTimeout(() => lookup("order", reference, email, { quiet: true }), 2500);
              }}
            />
          ) : null}
          {result?.kind === "appointment" ? <AppointmentResult appointment={result.data} /> : null}
        </div>
      </div>
    </div>
  );
}

function OrderResult({ order, email, onPaid }) {
  const address = order.shippingAddress ?? {};
  const stopped = order.status === "CANCELLED" || order.status === "REFUNDED";
  const currentStep = ORDER_STEPS.indexOf(order.status);
  const history = order.statusHistory ?? [];

  return (
    <section className={`card ${styles.result}`} aria-live="polite">
      <header className={styles.resultHead}>
        <div>
          <p className={styles.muted}>Order</p>
          <h3>#{order.orderNumber}</h3>
          <p className={styles.muted}>Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <span className={`${styles.badge} ${stopped ? styles.badgeStopped : ""}`}>
          {ORDER_STATUS[order.status] ?? order.status}
        </span>
      </header>

      {!stopped ? (
        <ol className={styles.steps}>
          {ORDER_STEPS.map((step, index) => (
            <li
              key={step}
              className={index <= currentStep ? styles.stepDone : styles.step}
              aria-current={index === currentStep ? "step" : undefined}
            >
              <span className={styles.dot} aria-hidden="true" />
              {ORDER_STATUS[step]}
            </li>
          ))}
        </ol>
      ) : null}

      <div className={styles.infoGrid}>
        <div>
          <h4>Delivery</h4>
          <p>{order.customerName}</p>
          <p>{[address.address, address.city, address.zip, address.country].filter(Boolean).join(", ")}</p>
          {!stopped && order.status !== "DELIVERED" && order.estimatedDelivery ? (
            <p><strong>Estimated:</strong> {order.estimatedDelivery}</p>
          ) : null}
        </div>
        <div>
          <h4>Payment</h4>
          <p>{order.paymentMethod === "CARD" ? "Credit/Debit Card" : "Cash on Delivery"}</p>
          <p><strong>Status:</strong> {PAYMENT_STATUS[order.paymentStatus] ?? order.paymentStatus}</p>
          {order.paidAt ? <p><strong>Paid:</strong> {formatDateTime(order.paidAt)}</p> : null}
          {order.paymentMethod === "CARD" && order.paymentStatus !== "PAID" && !stopped ? (
            <PayNowButton
              orderNumber={order.orderNumber}
              email={email}
              onPaid={onPaid}
              className={`btn btn-accent btn-sm ${styles.payBtn}`}
            >
              {order.paymentStatus === "FAILED" ? "Try Payment Again" : "Pay Now"}
            </PayNowButton>
          ) : null}
        </div>
      </div>

      <div className={styles.items}>
        {order.items.map((item, index) => (
          <div key={`${item.productId ?? item.name}-${index}`} className={styles.item}>
            {item.image ? (
              <img src={imageUrl(item.image, IMAGE_SIZES.miniThumb)} alt="" />
            ) : (
              <span className={styles.placeholder} aria-hidden="true"><LuGlasses /></span>
            )}
            <div>
              <p>{item.name}</p>
              <p className={styles.muted}>{[item.colorway, `Qty ${item.qty}`].filter(Boolean).join(" · ")}</p>
            </div>
            <span>{formatPrice(Number(item.price) * item.qty)}</span>
          </div>
        ))}
      </div>

      <div className={styles.totals}>
        <Row label="Subtotal" value={formatPrice(order.subtotal)} />
        {Number(order.discount) > 0 ? (
          <Row label={order.promoCode ? `Discount (${order.promoCode})` : "Discount"} value={`−${formatPrice(order.discount)}`} />
        ) : null}
        <Row label="Shipping" value={Number(order.shipping) === 0 ? "Free" : formatPrice(order.shipping)} />
        {Number(order.tax) > 0 ? <Row label="Tax" value={formatPrice(order.tax)} /> : null}
        <Row label="Total" value={formatPrice(order.total)} strong />
      </div>

      {history.length ? (
        <div>
          <h4>Updates</h4>
          <ul className={styles.timeline}>
            {history.map((entry, index) => (
              <li key={`${entry.createdAt}-${index}`}>
                <p>
                  <strong>{ORDER_STATUS[entry.status] ?? entry.status}</strong>
                  <span className={styles.muted}> · {formatDateTime(entry.createdAt)}</span>
                </p>
                {entry.note ? <p className={styles.note}>{entry.note}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className={`${styles.muted} ${styles.help}`}>
        <LuMessageSquare aria-hidden="true" />
        Questions about this order? <Link to="/contact">Contact us</Link> and mention #{order.orderNumber}.
      </p>
    </section>
  );
}

function AppointmentResult({ appointment }) {
  const stopped = appointment.status === "CANCELLED" || appointment.status === "NO_SHOW";

  return (
    <section className={`card ${styles.result}`} aria-live="polite">
      <header className={styles.resultHead}>
        <div>
          <p className={styles.muted}>Appointment</p>
          <h3>#{appointment.reference}</h3>
          <p className={styles.muted}>Requested {formatDateTime(appointment.createdAt)}</p>
        </div>
        <span className={`${styles.badge} ${stopped ? styles.badgeStopped : ""}`}>
          {APPOINTMENT_STATUS[appointment.status] ?? appointment.status}
        </span>
      </header>

      <div className={styles.infoGrid}>
        <div>
          <h4>Visit</h4>
          <p><strong>{formatVisitDate(appointment.date)}</strong></p>
          <p>at {formatTime(appointment.time)}</p>
          {appointment.status === "REQUESTED" ? (
            <p className={styles.muted}>This is your preferred time; we'll confirm the exact slot.</p>
          ) : null}
        </div>
        <div>
          <h4>Details</h4>
          <p><strong>Patient:</strong> {appointment.fullName}</p>
          <p><strong>Service:</strong> {appointment.service?.name || "General Consultation"}</p>
          <p><strong>Doctor:</strong> {appointment.doctor?.name || "Earliest available"}</p>
          {appointment.reason ? <p><strong>Reason:</strong> {appointment.reason}</p> : null}
        </div>
      </div>

      <p className={`${styles.muted} ${styles.help}`}>
        <LuMessageSquare aria-hidden="true" />
        Need to change or cancel? <Link to="/contact">Contact us</Link> and mention #{appointment.reference}.
      </p>
    </section>
  );
}

function Row({ label, value, strong }) {
  return (
    <div className={`${styles.row} ${strong ? styles.rowStrong : ""}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
