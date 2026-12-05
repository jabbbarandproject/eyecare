import styles from "./StarRating.module.css";

/** Simple 5-star display rating (non-interactive), rounded to nearest half. */
export default function StarRating({ rating = 0, size = "md" }) {
  const stars = [];
  for (let i = 1; i <= 5; i++) {
    const diff = rating - i + 1;
    let symbol = "☆";
    if (diff >= 1) symbol = "★";
    else if (diff >= 0.5) symbol = "★";
    stars.push(
      <span key={i} className={diff >= 0.5 ? styles.filled : styles.empty}>
        {symbol}
      </span>
    );
  }
  return (
    <span className={`${styles.stars} ${styles[size]}`} aria-label={`Rated ${rating} out of 5`}>
      {stars}
    </span>
  );
}
