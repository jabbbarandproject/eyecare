import { useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuChevronRight,
  LuCircleCheck,
  LuCircleX,
  LuMinus,
  LuPlus,
  LuRotateCcw,
  LuShieldCheck,
  LuShoppingBag,
  LuTruck,
  LuZap,
} from "react-icons/lu";
import { productsApi } from "../api/products.api";
import { getErrorMessage } from "../api/axiosClient";
import { normalizeProduct } from "../lib/adapters";
import { useCartStore } from "../store/useCartStore";
import StarRating from "../components/StarRating";
import ProductCard from "../components/ProductCard";
import { formatPrice } from "../utils/format";
import { IMAGE_SIZES, imageUrl } from "../lib/image";
import { SITE_IMAGES } from "../lib/siteImages";
import styles from "./ProductDetail.module.css";
import NotFound from "./NotFound";

const FALLBACK_IMAGE = SITE_IMAGES.productPlaceholder;

// Deterministic mock reviews generated from the product's rating/reviewCount
// so every product shows a believable (if synthetic) review set.
function buildMockReviews(product) {
  const names = ["Jordan M.", "Casey L.", "Taylor R.", "Sam W.", "Riley P."];
  const comments = [
    "Fits perfectly and the quality feels way better than the price suggests.",
    "Exactly as described — ordering was easy and delivery was fast.",
    "Great frame, lightweight, and the color is even nicer in person.",
    "Comfortable for all-day wear. Would buy another pair.",
    "Good value. Lens quality is solid and the case included is a nice touch.",
  ];
  return names.slice(0, 3).map((name, index) => ({
    id: `${product.id}-rev-${index}`,
    name,
    rating: Math.max(3, Math.round(product.rating) - (index === 2 ? 1 : 0)),
    comment: comments[(index + product.id.length) % comments.length],
    date: new Date(Date.now() - (index + 1) * 9 * 86400000).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  }));
}

export default function ProductDetail() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      setLoading(true);
      setError(null);

      try {
        const rawProduct = await productsApi.get(productId);
        const normalized = normalizeProduct(rawProduct);

        if (!active) return;
        setProduct(normalized);
        setActiveImage(0);
        setQty(1);

        const relatedResult = await productsApi.list({
          category: normalized.categorySlug || normalized.category,
          limit: 5,
        });

        if (!active) return;
        setRelated(
          relatedResult.items
            .map(normalizeProduct)
            .filter((item) => item.id !== normalized.id)
            .slice(0, 4)
        );
      } catch (loadError) {
        if (active) setError(loadError);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProduct();

    return () => {
      active = false;
    };
  }, [productId]);

  const reviews = useMemo(
    () => (product ? buildMockReviews(product) : []),
    [product]
  );

  if (loading) {
    return (
      <div className="page section">
        <div className="container">
          <div className={styles.layout} aria-busy="true">
            <div className={`skeleton ${styles.mainImage}`} />
            <div className={styles.info}>
              <div className="skeleton" style={{ width: "30%", height: 12 }} />
              <div className="skeleton" style={{ width: "75%", height: 36, marginTop: 16 }} />
              <div className="skeleton" style={{ width: "25%", height: 28, marginTop: 24 }} />
              <div className="skeleton" style={{ width: "100%", height: 96, marginTop: 24 }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    if (error?.status === 404 || !product) return <NotFound />;

    return (
      <div className="page section">
        <div className="container">
          <div className="card" style={{ padding: "var(--sp-8)", textAlign: "center" }}>
            <h2>We couldn't load this product</h2>
            <p style={{ color: "var(--text-secondary)", marginTop: "var(--sp-2)" }}>
              {getErrorMessage(error)}
            </p>
            <button
              type="button"
              className="btn btn-outline"
              style={{ marginTop: "var(--sp-4)" }}
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const images = product.images.length > 0 ? product.images : [FALLBACK_IMAGE];
  const outOfStock = product.inStock === false;
  const maxQty = Number.isFinite(product.stock) && product.stock > 0 ? product.stock : Infinity;

  function handleAddToCart() {
    if (outOfStock) {
      toast.error("This product is currently out of stock");
      return;
    }
    addItem(product, qty);
    toast.success(`${qty} × ${product.name} added to cart`);
  }

  function handleBuyNow() {
    if (outOfStock) {
      toast.error("This product is currently out of stock");
      return;
    }
    addItem(product, qty);
    navigate("/cart");
  }

  return (
    <div className="page section">
      <div className="container">
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link to="/shop">Shop</Link>
          <LuChevronRight aria-hidden="true" />
          <Link to={`/shop?category=${encodeURIComponent(product.categorySlug || product.category)}`}>
            {product.category}
          </Link>
          <LuChevronRight aria-hidden="true" />
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className={styles.layout}>
          <div className={styles.gallery}>
            <div className={styles.mainImage}>
              <img
                src={imageUrl(images[activeImage] ?? images[0], IMAGE_SIZES.detail)}
                alt={`${product.name} — view ${activeImage + 1}`}
              />
            </div>
            <div className={styles.thumbRow}>
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  className={`${styles.thumb} ${index === activeImage ? styles.active : ""}`}
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1}`}
                >
                  <img src={imageUrl(image, IMAGE_SIZES.detailThumb)} alt="" />
                </button>
              ))}
            </div>
          </div>

          <div className={styles.info}>
            <span className={styles.category}>{product.category}</span>
            <h1 className={styles.name}>{product.name}</h1>
            <div className={styles.ratingRow}>
              <StarRating rating={product.rating} />
              <span>
                {product.rating.toFixed(1)} ({product.reviewCount} reviews)
              </span>
            </div>
            <p className={styles.price}>
              {formatPrice(product.price)}
              {product.compareAtPrice > product.price ? (
                <s className={styles.compareAt}>{formatPrice(product.compareAtPrice)}</s>
              ) : null}
            </p>
            <p className={styles.description}>{product.description}</p>

            <div className={styles.specGrid}>
              <div className={styles.specItem}>
                <span>Material</span>
                <span>{product.material}</span>
              </div>
              <div className={styles.specItem}>
                <span>Lens Type</span>
                <span>{product.lensType}</span>
              </div>
              <div className={styles.specItem}>
                <span>Size</span>
                <span>{product.size}</span>
              </div>
              <div className={styles.specItem}>
                <span>Colorway</span>
                <span>{product.colorway}</span>
              </div>
            </div>

            <p className={`${styles.stock} ${outOfStock ? styles.stockOut : ""}`}>
              {outOfStock ? <LuCircleX aria-hidden="true" /> : <LuCircleCheck aria-hidden="true" />}
              {outOfStock ? "Out of stock" : `In stock — ${product.stock} available`}
            </p>

            <div className={styles.purchaseRow}>
              <div className={styles.qtyControl}>
                <button
                  type="button"
                  onClick={() => setQty((current) => Math.max(1, current - 1))}
                  aria-label="Decrease quantity"
                  disabled={qty <= 1}
                >
                  <LuMinus aria-hidden="true" />
                </button>
                <span aria-live="polite">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((current) => Math.min(current + 1, maxQty))}
                  aria-label="Increase quantity"
                  disabled={qty >= maxQty}
                >
                  <LuPlus aria-hidden="true" />
                </button>
              </div>
              <div className={styles.actionBtns}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleAddToCart}
                  disabled={outOfStock}
                >
                  <LuShoppingBag aria-hidden="true" />
                  Add to Cart
                </button>
                <button
                  type="button"
                  className="btn btn-accent"
                  onClick={handleBuyNow}
                  disabled={outOfStock}
                >
                  <LuZap aria-hidden="true" />
                  Buy Now
                </button>
              </div>
            </div>

            <ul className={styles.perks}>
              <li><LuTruck aria-hidden="true" /> Free delivery on qualifying orders</li>
              <li><LuShieldCheck aria-hidden="true" /> 2-year frame warranty</li>
              <li><LuRotateCcw aria-hidden="true" /> 30-day easy returns</li>
            </ul>
          </div>
        </div>

        {related.length > 0 && (
          <div className={styles.relatedSection}>
            <h2 className={styles.subheading}>You might also like</h2>
            <div className={styles.relatedGrid}>
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        )}

        <div className={styles.reviewsSection}>
          <h2 className={styles.subheading}>Customer Reviews</h2>
          <div className={styles.reviewSummary}>
            <span className={styles.reviewScore}>{product.rating.toFixed(1)}</span>
            <div>
              <StarRating rating={product.rating} size="lg" />
              <p className={styles.reviewBasis}>Based on {product.reviewCount} reviews</p>
            </div>
          </div>
          <div className={styles.reviewList}>
            {reviews.map((review) => (
              <div key={review.id} className={`card ${styles.reviewCard}`}>
                <div className={styles.reviewHead}>
                  <span className={styles.reviewAvatar} aria-hidden="true">{review.name.charAt(0)}</span>
                  <span className={styles.reviewMeta}>
                    <span className={styles.reviewAuthor}>{review.name}</span>
                    <span className={styles.reviewDate}>{review.date}</span>
                  </span>
                  <StarRating rating={review.rating} size="sm" />
                </div>
                <p className={styles.reviewText}>{review.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
