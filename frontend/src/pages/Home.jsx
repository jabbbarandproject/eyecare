import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { LuArrowRight, LuCalendarCheck, LuQuote, LuStar, LuTruck } from "react-icons/lu";
import { SERVICES } from "../data/services";
import { TESTIMONIALS, TRUST_BADGES } from "../data/testimonials";
import ProductCard from "../components/ProductCard";
import ProductCardSkeleton from "../components/ProductCardSkeleton";
import StarRating from "../components/StarRating";
import { useCatalogStore } from "../store/useCatalogStore";
import { IMAGE_SIZES, imageUrl } from "../lib/image";
import { getServiceIcon } from "../lib/icons";
import { SITE_IMAGES } from "../lib/siteImages";
import styles from "./Home.module.css";

export default function Home() {
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);
  const loading = useCatalogStore((s) => s.loading);
  const fetchCatalog = useCatalogStore((s) => s.fetchCatalog);
  const [email, setEmail] = useState("");

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const featured = (
    products.some((product) => product.isFeatured)
      ? products.filter((product) => product.isFeatured)
      : products
  ).slice(0, 4);

  // Category tiles: the category's own image, else its first product photo,
  // else a stable placeholder.
  const categoryTiles = categories.slice(0, 6).map((category) => {
    const sample = products.find(
      (product) =>
        product.categoryId === category.id || product.categorySlug === category.slug
    );
    const count =
      category.productCount ??
      products.filter((product) => product.categoryId === category.id).length;
    const source =
      category.imageUrl ||
      sample?.images?.[0] ||
      SITE_IMAGES.productPlaceholder;
    return { ...category, count, image: imageUrl(source, IMAGE_SIZES.categoryTile) };
  });

  function handleNewsletterSubmit(e) {
    e.preventDefault();
    if (!email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    toast.success("You're subscribed! Welcome to Lumen.");
    setEmail("");
  }

  return (
    <div className="page">
      {/* ---------------- HERO ---------------- */}
      <section className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <div>
            <span className={styles.heroEyebrow}>Board-Certified Eye Care · Est. 2010</span>
            <h1 className={styles.heroTitle}>
              See the world in <em>crystal clarity</em>
            </h1>
            <p className={styles.heroSubtitle}>
              From comprehensive eye exams to designer prescription eyewear — Lumen Eye Care
              combines clinical expertise with a shopping experience that actually feels good.
            </p>
            <div className={styles.heroActions}>
              <Link to="/book-appointment" className="btn btn-accent btn-lg">
                <LuCalendarCheck aria-hidden="true" />
                Book an Eye Exam
              </Link>
              <Link to="/shop" className="btn btn-outline-light btn-lg">
                Shop Eyewear
                <LuArrowRight aria-hidden="true" />
              </Link>
            </div>
            <dl className={styles.heroStats}>
              <div><dt>40k+</dt><dd>Patients cared for</dd></div>
              <div><dt>15</dt><dd>Years in practice</dd></div>
              <div><dt>4.9</dt><dd>Average rating</dd></div>
            </dl>
          </div>
          <div className={styles.heroVisual}>
            <div className={styles.heroImageCard}>
              <img src={imageUrl(SITE_IMAGES.homeHero, IMAGE_SIZES.hero)} alt="Patient smiling after an eye exam at Lumen Eye Care" />
            </div>
            <div className={`${styles.floatBadge} ${styles.floatBadgeTop}`}>
              <span className={`icon-chip icon-chip--amber ${styles.floatIcon}`}><LuStar aria-hidden="true" /></span>
              <span>
                <strong>4.9 / 5 rating</strong>
                <small>from 1,200+ patients</small>
              </span>
            </div>
            <div className={`${styles.floatBadge} ${styles.floatBadgeBottom}`}>
              <span className={`icon-chip ${styles.floatIcon}`}><LuTruck aria-hidden="true" /></span>
              <span>
                <strong>Free delivery</strong>
                <small>on eyewear orders</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- TRUST BADGES ---------------- */}
      <section className={styles.trustBar}>
        <div className={`container ${styles.trustGrid}`}>
          {TRUST_BADGES.map((b) => (
            <div key={b.id} className={styles.trustItem}>
              <span className="icon-chip" aria-hidden="true"><b.Icon /></span>
              <span>
                <strong>{b.label}</strong>
                <small>{b.detail}</small>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- FEATURED PRODUCTS ---------------- */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Featured Eyewear</span>
            <h2>Best-selling frames this season</h2>
            <p>Hand-picked prescription glasses and sunglasses, fitted and shipped to your door.</p>
          </div>
          <div className={styles.productGrid}>
            {loading && products.length === 0
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          <div className={styles.viewAllWrap}>
            <Link to="/shop" className="btn btn-outline">
              View Full Catalog
              <LuArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------------- SHOP BY CATEGORY ---------------- */}
      {categoryTiles.length > 0 ? (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="section-head">
              <span className="eyebrow">Shop by Category</span>
              <h2>Find the right pair faster</h2>
            </div>
            <div className={styles.categoryGrid}>
              {categoryTiles.map((category) => (
                <Link
                  key={category.id}
                  to={`/shop?category=${encodeURIComponent(category.slug || category.name)}`}
                  className={styles.categoryTile}
                >
                  <img src={category.image} alt="" loading="lazy" />
                  <span className={styles.categoryTileBody}>
                    <span>
                      <span className={styles.categoryTileName}>{category.name}</span>
                      {category.count ? (
                        <span className={styles.categoryTileCount}>
                          {category.count} product{category.count === 1 ? "" : "s"}
                        </span>
                      ) : null}
                    </span>
                    <span className={styles.categoryTileArrow} aria-hidden="true"><LuArrowRight /></span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ---------------- SERVICES OVERVIEW ---------------- */}
      <section className={`section ${styles.servicesStrip}`}>
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Our Services</span>
            <h2>Comprehensive eye care, all in one place</h2>
            <p>From routine exams to surgical care, our ophthalmologists support every stage of your vision.</p>
          </div>
          <div className={styles.serviceMiniGrid}>
            {SERVICES.slice(0, 4).map((s) => {
              const Icon = getServiceIcon(s);
              return (
                <Link to="/services" key={s.id} className={styles.serviceMini}>
                  <span className="icon-chip" aria-hidden="true"><Icon /></span>
                  <h3>{s.name}</h3>
                  <p>{s.shortBlurb}</p>
                  <span className={styles.serviceMiniLink}>
                    Learn more <LuArrowRight aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------- CTA BANNER ---------------- */}
      <section className="section">
        <div className="container">
          <div className={styles.ctaBanner}>
            <div>
              <h2>Not sure what your eyes need?</h2>
              <p>Book a comprehensive eye exam and our ophthalmologists will map out a care plan tailored to you.</p>
            </div>
            <Link to="/book-appointment" className="btn btn-primary btn-lg">
              <LuCalendarCheck aria-hidden="true" />
              Book an Eye Exam
            </Link>
          </div>
        </div>
      </section>

      {/* ---------------- TESTIMONIALS ---------------- */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Patient Stories</span>
            <h2>Loved by patients and shoppers alike</h2>
          </div>
          <div className={styles.testimonialGrid}>
            {TESTIMONIALS.slice(0, 4).map((t) => (
              <figure key={t.id} className={styles.testimonialCard}>
                <div className={styles.testimonialTop}>
                  <StarRating rating={t.rating} />
                  <LuQuote className={styles.quoteMark} aria-hidden="true" />
                </div>
                <blockquote className={styles.testimonialQuote}>{t.quote}</blockquote>
                <figcaption className={styles.testimonialFooter}>
                  <span className={styles.avatar} aria-hidden="true">{t.name.charAt(0)}</span>
                  <span>
                    <span className={styles.testimonialAuthor}>{t.name}</span>
                    <span className={styles.testimonialContext}>{t.context}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- NEWSLETTER ---------------- */}
      <section className="section">
        <div className="container">
          <div className={styles.newsletter}>
            <span className="eyebrow">Newsletter</span>
            <h2>Stay in focus</h2>
            <p>Get eye-health tips, new frame drops, and exclusive subscriber discounts.</p>
            <form className={styles.newsletterForm} onSubmit={handleNewsletterSubmit}>
              <label htmlFor="newsletter-email" className="visually-hidden">Email address</label>
              <input
                id="newsletter-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-accent">Subscribe</button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
