import { useLocation, Link, Navigate } from "react-router-dom";
import {
  LuArrowRight,
  LuBanknote,
  LuCircleCheck,
  LuCreditCard,
  LuGlasses,
  LuMapPin,
  LuPackageSearch,
  LuTruck,
} from "react-icons/lu";
import { useOrdersStore } from "../store/useOrdersStore";
import { formatPrice } from "../utils/format";
import { IMAGE_SIZES, imageUrl } from "../lib/image";
import styles from "./OrderConfirmation.module.css";

export default function OrderConfirmation() {
  const location = useLocation();
  const orderId = location.state?.orderId;
  const getOrderById = useOrdersStore((s) => s.getOrderById);
  const order = orderId ? getOrderById(orderId) : null;

  // If someone lands here directly (refresh with no state, or stale link),
  // send them to the shop rather than showing a broken confirmation page.
  if (!order) {
    return <Navigate to="/shop" replace />;
  }

  const address = order.shippingAddress ?? {};
  const isCard = order.paymentMethod === "CARD" || order.paymentMethod === "card";
  const trackHref = `/track?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(
    order.customerEmail ?? address.email ?? ""
  )}`;

  return (
    <div className="page section">
      <div className="container">
        <div className={`card ${styles.wrap}`}>
          <header className={styles.head}>
            <span className={styles.icon} aria-hidden="true"><LuCircleCheck /></span>
            <h1>Thank you — your order is in!</h1>
            <p>We've received your order and will email you when it ships.</p>
            <span className={styles.orderId}>Order #{order.orderNumber ?? order.id}</span>
          </header>

          <div className={styles.infoGrid}>
            <div className={styles.infoItem}>
              <span className="icon-chip" aria-hidden="true"><LuTruck /></span>
              <div>
                <span className={styles.infoLabel}>Estimated delivery</span>
                <span className={styles.infoValue}>{order.estimatedDelivery || "3–5 business days"}</span>
              </div>
            </div>
            <div className={styles.infoItem}>
              <span className="icon-chip" aria-hidden="true"><LuMapPin /></span>
              <div>
                <span className={styles.infoLabel}>Shipping to</span>
                <span className={styles.infoValue}>
                  {[address.address, address.city, address.zip].filter(Boolean).join(", ")}
                </span>
              </div>
            </div>
            <div className={styles.infoItem}>
              <span className="icon-chip" aria-hidden="true">{isCard ? <LuCreditCard /> : <LuBanknote />}</span>
              <div>
                <span className={styles.infoLabel}>Payment</span>
                <span className={styles.infoValue}>{isCard ? "Credit/Debit Card" : "Cash on Delivery"}</span>
              </div>
            </div>
          </div>

          <div className={styles.itemsList}>
            {order.items.map((item) => (
              <div key={item.id} className={styles.item}>
                {item.image ? (
                  <img src={imageUrl(item.image, IMAGE_SIZES.miniThumb)} alt={item.name} />
                ) : (
                  <span className={styles.itemPlaceholder} aria-hidden="true"><LuGlasses /></span>
                )}
                <div>
                  <span className={styles.itemName}>{item.name}</span>
                  <span className={styles.itemQty}>Qty {item.qty}</span>
                </div>
                <span className={styles.itemPrice}>{formatPrice(item.price * item.qty)}</span>
              </div>
            ))}
          </div>

          <div className={styles.totalsBox}>
            <div className={styles.totalsRow}>
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className={`${styles.totalsRow} ${styles.discount}`}>
                <span>Discount</span>
                <span>−{formatPrice(order.discount)}</span>
              </div>
            )}
            <div className={styles.totalsRow}>
              <span>Shipping</span>
              <span>{order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</span>
            </div>
            {order.tax > 0 && (
              <div className={styles.totalsRow}>
                <span>Tax</span>
                <span>{formatPrice(order.tax)}</span>
              </div>
            )}
            <div className={`${styles.totalsRow} ${styles.grand}`}>
              <span>Total</span>
              <span>{formatPrice(order.total)}</span>
            </div>
          </div>

          <div className={styles.actions}>
            <Link to={trackHref} className="btn btn-primary">
              <LuPackageSearch aria-hidden="true" />
              Track This Order
            </Link>
            <Link to="/shop" className="btn btn-outline">
              Continue Shopping
              <LuArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
