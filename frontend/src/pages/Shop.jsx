import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LuSearch, LuSearchX, LuSlidersHorizontal, LuTriangleAlert, LuX } from "react-icons/lu";
import ProductCard from "../components/ProductCard";
import ProductCardSkeleton from "../components/ProductCardSkeleton";
import { useCatalogStore } from "../store/useCatalogStore";
import { formatPrice } from "../utils/format";
import styles from "./Shop.module.css";

const SORT_OPTIONS = [
  { value: "popularity", label: "Most Popular" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);
  const loading = useCatalogStore((s) => s.loading);
  const error = useCatalogStore((s) => s.error);
  const fetchCatalog = useCatalogStore((s) => s.fetchCatalog);

  const query = searchParams.get("q") || "";
  const initialCategory = searchParams.get("category") || "";

  const [selectedCategories, setSelectedCategories] = useState(
    initialCategory ? [initialCategory] : []
  );
  const [shapes, setShapes] = useState([]);
  const [genders, setGenders] = useState([]);
  const [maxPrice, setMaxPrice] = useState(null);
  const [sortBy, setSortBy] = useState("popularity");
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(query);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  // `?category=` may carry a slug (home tiles, product breadcrumbs) or a name;
  // the checkboxes work with names, so resolve it once categories are loaded.
  useEffect(() => {
    if (!initialCategory) {
      setSelectedCategories([]);
      return;
    }
    const match = categories.find(
      (category) => category.slug === initialCategory || category.name === initialCategory
    );
    setSelectedCategories([match?.name ?? initialCategory]);
  }, [initialCategory, categories]);

  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  const priceCeiling = useMemo(
    () => products.reduce((max, product) => Math.max(max, product.price), 0),
    [products]
  );
  const effectiveMaxPrice = maxPrice ?? priceCeiling;

  const categoryNames = useMemo(
    () => categories.map((category) => category.name),
    [categories]
  );

  const frameShapes = useMemo(
    () =>
      [...new Set(products.map((product) => product.frameShape))]
        .filter((shape) => shape && shape !== "N/A")
        .sort(),
    [products]
  );

  const genderOptions = useMemo(
    () =>
      [...new Set(products.map((product) => product.gender))]
        .filter(Boolean)
        .sort(),
    [products]
  );

  function toggleValue(list, setList, value) {
    setList(
      list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
    );
  }

  function clearFilters() {
    setSelectedCategories([]);
    setShapes([]);
    setGenders([]);
    setMaxPrice(null);
    setSearchInput("");
    setSearchParams({});
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (searchInput.trim()) params.set("q", searchInput.trim());
    else params.delete("q");
    setSearchParams(params);
  }

  const filtered = useMemo(() => {
    let list = products.filter((product) => {
      if (query && !product.name.toLowerCase().includes(query.toLowerCase())) {
        return false;
      }
      if (
        selectedCategories.length &&
        !selectedCategories.includes(product.category) &&
        !selectedCategories.includes(product.categorySlug)
      ) {
        return false;
      }
      if (shapes.length && !shapes.includes(product.frameShape)) return false;
      if (genders.length && !genders.includes(product.gender)) return false;
      if (effectiveMaxPrice > 0 && product.price > effectiveMaxPrice) return false;
      return true;
    });

    switch (sortBy) {
      case "price-asc":
        list = [...list].sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list = [...list].sort((a, b) => b.price - a.price);
        break;
      case "rating":
        list = [...list].sort((a, b) => b.rating - a.rating);
        break;
      default:
        list = [...list].sort((a, b) => b.popularity - a.popularity);
    }

    return list;
  }, [
    products,
    query,
    selectedCategories,
    shapes,
    genders,
    effectiveMaxPrice,
    sortBy,
  ]);

  const showSkeletons = loading && products.length === 0;

  return (
    <div className="page">
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Optical Shop</span>
          <h1>Shop Eyewear</h1>
          <p>
            Prescription glasses, sunglasses, contact lenses, and accessories —
            fitted for every lifestyle.
          </p>
          <form onSubmit={handleSearchSubmit} className={styles.searchForm} role="search">
            <LuSearch className={styles.searchIcon} aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by product name…"
              aria-label="Search products"
            />
            <button type="submit" className="btn btn-accent btn-sm">
              Search
            </button>
          </form>
        </div>
      </section>

      <section className={`section ${styles.shopSection}`}>
        <div className="container">
          <button
            type="button"
            className={`btn btn-outline btn-sm ${styles.mobileFilterToggle}`}
            onClick={() => setFilterPanelOpen((value) => !value)}
            aria-expanded={filterPanelOpen}
          >
            {filterPanelOpen ? <LuX aria-hidden="true" /> : <LuSlidersHorizontal aria-hidden="true" />}
            {filterPanelOpen ? "Hide Filters" : "Show Filters"}
          </button>

          <div className={styles.layout}>
            <aside
              className={`card ${styles.filterPanel} ${filterPanelOpen ? styles.open : ""}`}
            >
              <div className={styles.filterHead}>
                <span>
                  <LuSlidersHorizontal aria-hidden="true" />
                  Filters
                </span>
                <button type="button" className={styles.clearBtn} onClick={clearFilters}>
                  Clear all
                </button>
              </div>

              <div className={styles.filterGroup}>
                <h4>Category</h4>
                {categoryNames.map((category) => (
                  <label key={category} className={styles.checkRow}>
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(category)}
                      onChange={() =>
                        toggleValue(selectedCategories, setSelectedCategories, category)
                      }
                    />
                    {category}
                  </label>
                ))}
              </div>

              <div className={styles.filterGroup}>
                <h4>Frame Shape</h4>
                {frameShapes.map((shape) => (
                  <label key={shape} className={styles.checkRow}>
                    <input
                      type="checkbox"
                      checked={shapes.includes(shape)}
                      onChange={() => toggleValue(shapes, setShapes, shape)}
                    />
                    {shape}
                  </label>
                ))}
              </div>

              <div className={styles.filterGroup}>
                <h4>Gender</h4>
                {genderOptions.map((gender) => (
                  <label key={gender} className={styles.checkRow}>
                    <input
                      type="checkbox"
                      checked={genders.includes(gender)}
                      onChange={() => toggleValue(genders, setGenders, gender)}
                    />
                    {gender}
                  </label>
                ))}
              </div>

              <div className={styles.filterGroup}>
                <h4>Max Price</h4>
                <div className={styles.priceRange}>
                  <input
                    type="range"
                    min={0}
                    max={priceCeiling || 100}
                    step={5}
                    value={effectiveMaxPrice}
                    onChange={(event) => setMaxPrice(Number(event.target.value))}
                  />
                  <span className={styles.priceLabel}>
                    Up to {formatPrice(effectiveMaxPrice)}
                  </span>
                </div>
              </div>

            </aside>

            <div>
              <div className={styles.toolbar}>
                <span className={styles.resultCount}>
                  {showSkeletons
                    ? "Loading…"
                    : `${filtered.length} product${filtered.length !== 1 ? "s" : ""}`}
                  {query && !showSkeletons ? ` for "${query}"` : ""}
                </span>
                <select
                  className={styles.sortSelect}
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  aria-label="Sort products"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {showSkeletons ? (
                <div className={styles.grid}>
                  {Array.from({ length: 6 }).map((_, index) => (
                    <ProductCardSkeleton key={index} />
                  ))}
                </div>
              ) : error ? (
                <div className={`card ${styles.emptyState}`}>
                  <span className={`icon-chip icon-chip--amber ${styles.emptyIcon}`} aria-hidden="true"><LuTriangleAlert /></span>
                  <h3>We couldn't load the shop</h3>
                  <p>{error}</p>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => fetchCatalog({ force: true })}
                  >
                    Try Again
                  </button>
                </div>
              ) : filtered.length > 0 ? (
                <div className={styles.grid}>
                  {filtered.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              ) : (
                <div className={`card ${styles.emptyState}`}>
                  <span className={`icon-chip ${styles.emptyIcon}`} aria-hidden="true"><LuSearchX /></span>
                  <h3>No products match your filters</h3>
                  <p>Try adjusting your filters or clearing your search.</p>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={clearFilters}
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
