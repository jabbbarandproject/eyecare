import { LuStar } from "react-icons/lu";
import styles from "./StarRating.module.css";

/** Five-star display rating (non-interactive), rounded to the nearest half. */
export default function StarRating({ rating = 0, size = "md" }) {
  const value = Math.round(Number(rating || 0) * 2) / 2;

  return (
    <span className={`${styles.stars} ${styles[size]}`} role="img" aria-label={`Rated ${value} out of 5`}>
      {Array.from({ length: 5 }, (_, index) => {
        const fill = Math.max(0, Math.min(1, value - index));
        return (
          <span key={index} className={styles.star} aria-hidden="true">
            <LuStar className={styles.empty} />
            {fill > 0 ? (
              <span className={styles.fill} style={{ width: `${fill * 100}%` }}>
                <LuStar className={styles.filled} />
              </span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
}
