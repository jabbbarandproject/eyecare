import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuArrowLeft,
  LuArrowRight,
  LuLock,
  LuMinus,
  LuPlus,
  LuShoppingBag,
  LuTag,
  LuTrash2,
  LuTruck,
  LuX,
} from "react-icons/lu";
import { useCartStore } from "../store/useCartStore";
import { useSettingsStore } from "../store/useSettingsStore";
import { getErrorMessage } from "../api/axiosClient";
import { formatPrice } from "../utils/format";
import { IMAGE_SIZES, imageUrl } from "../lib/image";
import styles from "./Cart.module.css";

export default function Cart() {
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const applyPromo = useCartStore((s) => s.applyPromo);
  const removePromo = useCartStore((s) => s.removePromo);
  const promoCode = useCartStore((s) => s.promoCode);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getDiscount = useCartStore((s) => s.getDiscount);
  const getShipping = useCartStore((s) => s.getShipping);
  const getTax = useCartStore((s) => s.getTax);
  // Re-render when delivery/tax settings arrive.
  useSettingsStore((s) => s.settings);
  const getTotal = useCartStore((s) => s.getTotal);
  const freeThreshold = useSettingsStore((s) => Number(s.settings.shipping?.freeThreshold ?? 0));

  const [promoInput, setPromoInput] = useState("");
  const navigate = useNavigate();

  const subtotal = getSubtotal();
  const discount = getDiscount();
  const shipping = getShipping();
  const tax = getTax();
  const total = getTotal();

  async function handleApplyPromo(e) {
    e.preventDefault();
    const code = promoInput.trim();
    if (!code) return;

    try {
      const promo = await applyPromo(code);
      toast.success(`Promo applied: ${promo.code}`);
      setPromoInput("");
    } catch (error) {
      toast.error(getErrorMessage(error, "Invalid promo code"));
    }
  }

  if (items.length === 0) {
    return (
      <div className="page section">
        <div className="container">
          <div className={`card ${styles.emptyCart}`}>
            <span className={`icon-chip ${styles.emptyIcon}`} aria-hidden="true"><LuShoppingBag /></span>
            <h2>Your cart is empty</h2>
            <p>Browse our collection of prescription glasses, sunglasses, and more.</p>
            <Link to="/shop" className="btn btn-primary">
              Shop Eyewear
              <LuArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page section">
      <div className="container">
        <header className="page-header">
          <h1>Your Cart</h1>
          <p>{items.reduce((sum, item) => sum + item.qty, 0)} item{items.reduce((sum, item) => sum + item.qty, 0) === 1 ? "" : "s"} ready for checkout</p>
        </header>
        <div className={styles.layout}>
          <div className={`card ${styles.itemsCard}`}>
            {items.map((item) => (
              <div key={item.id} className={styles.item}>
                <Link to={`/shop/${item.id}`} className={styles.itemImage}>
                  <img src={imageUrl(item.image, IMAGE_SIZES.cartThumb)} alt={item.name} />
                </Link>
                <div className={styles.itemInfo}>
                  <h3>
                    <Link to={`/shop/${item.id}`}>{item.name}</Link>
                  </h3>
                  <p>{item.colorway}</p>
                </div>
                <div className={styles.itemQty}>
                  <button type="button" onClick={() => updateQty(item.id, item.qty - 1)} aria-label="Decrease quantity">
                    <LuMinus aria-hidden="true" />
                  </button>
                  <span>{item.qty}</span>
                  <button type="button" onClick={() => updateQty(item.id, item.qty + 1)} aria-label="Increase quantity">
                    <LuPlus aria-hidden="true" />
                  </button>
                </div>
                <div className={styles.itemPriceCol}>
                  <span className={styles.itemPrice}>{formatPrice(item.price * item.qty)}</span>
                  <button type="button" className={styles.removeBtn} onClick={() => removeItem(item.id)}>
                    <LuTrash2 aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className={`card ${styles.summaryCard}`}>
            <h3>Order Summary</h3>

            {shipping > 0 && freeThreshold > subtotal ? (
              <p className={styles.freeShipHint}>
                <LuTruck aria-hidden="true" />
                Add {formatPrice(freeThreshold - subtotal)} more for free delivery
              </p>
            ) : null}

            {promoCode ? (
              <div className={styles.promoApplied}>
                <span><LuTag aria-hidden="true" /> {promoCode} applied</span>
                <button type="button" onClick={removePromo} aria-label="Remove promo code">
                  <LuX aria-hidden="true" />
                </button>
              </div>
            ) : (
              <form className={styles.promoRow} onSubmit={handleApplyPromo}>
                <LuTag className={styles.promoIcon} aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Promo code"
                  aria-label="Promo code"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                />
                <button type="submit" className="btn btn-outline btn-sm">Apply</button>
              </form>
            )}

            <div className={styles.summaryRow}>
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className={`${styles.summaryRow} ${styles.discount}`}>
                <span>Discount</span>
                <span>−{formatPrice(discount)}</span>
              </div>
            )}
            <div className={styles.summaryRow}>
              <span>Shipping</span>
              <span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span>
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

            <button type="button" className={`btn btn-accent btn-block btn-lg ${styles.checkoutBtn}`} onClick={() => navigate("/checkout")}>
              <LuLock aria-hidden="true" />
              Proceed to Checkout
            </button>
            <Link to="/shop" className={styles.continueLink}>
              <LuArrowLeft aria-hidden="true" />
              Continue Shopping
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
