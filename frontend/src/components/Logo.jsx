import { Link } from "react-router-dom";
import styles from "./Logo.module.css";

/**
 * Custom logomark: an eye (ellipse + iris) sitting inside a glasses lens ring,
 * paired with the "Lumen Eye Care" wordmark. Pure inline SVG, no external asset.
 */
export default function Logo({ variant = "dark" }) {
  return (
    <Link to="/" className={`${styles.logo} ${variant === "light" ? styles.light : ""}`} aria-label="Lumen Eye Care — Home">
      <svg width="38" height="38" viewBox="0 0 38 38" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.mark}>
        <circle cx="19" cy="19" r="17.5" stroke="currentColor" strokeWidth="2" className={styles.ring} />
        <path
          d="M6 19C9.5 12.5 14 9.5 19 9.5C24 9.5 28.5 12.5 32 19C28.5 25.5 24 28.5 19 28.5C14 28.5 9.5 25.5 6 19Z"
          className={styles.eyeShape}
        />
        <circle cx="19" cy="19" r="5.5" className={styles.iris} />
        <circle cx="19" cy="19" r="2.1" className={styles.pupil} />
      </svg>
      <span className={styles.wordmark}>
        Lumen <em>Eye Care</em>
      </span>
    </Link>
  );
}
