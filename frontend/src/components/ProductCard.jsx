import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { LuShoppingBag } from "react-icons/lu";
import StarRating from "./StarRating";
import { useCartStore } from "../store/useCartStore";
import { formatPrice } from "../utils/format";
import { IMAGE_SIZES, imageUrl } from "../lib/image";
import { SITE_IMAGES } from "../lib/siteImages";

import styles from "./ProductCard.module.css";

const FALLBACK_IMAGE = SITE_IMAGES.productPlaceholder;

export default function ProductCard({ product }) {
  const addItem = useCartStore((s) => s.addItem);
  const outOfStock = product.inStock === false;

  function handleAddToCart(event) {
    event.preventDefault();
    event.stopPropagation();
    if (outOfStock) return;
    addItem(product, 1);
    toast.success(`${product.name} added to cart`);
  }

  return (
    <Link to={`/shop/${product.id}`} className={`card ${styles.card}`}>
      <div className={styles.imageWrap}>
        <img
          src={imageUrl(product.images?.[0] || FALLBACK_IMAGE, IMAGE_SIZES.card)}
          alt={product.name}
          loading="lazy"
        />
        <span className={styles.categoryTag}>{product.category}</span>
        <button
          type="button"
          className={styles.quickAdd}
          onClick={handleAddToCart}
          aria-label={`Add ${product.name} to cart`}
          disabled={outOfStock}
        >
          {outOfStock ? (
            "Out of Stock"
          ) : (
            <>
              <LuShoppingBag aria-hidden="true" />
              Add to Cart
            </>
          )}
        </button>
      </div>
      <div className={styles.body}>
        <p className={styles.colorway}>{product.colorway}</p>
        <h3 className={styles.name}>{product.name}</h3>
        <div className={styles.ratingRow}>
          <StarRating rating={product.rating} size="sm" />
          <span className={styles.reviewCount}>({product.reviewCount})</span>
        </div>
        <p className={styles.price}>
          {formatPrice(product.price)}
          {product.compareAtPrice > product.price ? (
            <s className={styles.compareAt}>{formatPrice(product.compareAtPrice)}</s>
          ) : null}
        </p>
      </div>
    </Link>
  );
}
