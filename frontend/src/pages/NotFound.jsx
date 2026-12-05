import { Link } from "react-router-dom";
import { LuArrowLeft, LuGlasses } from "react-icons/lu";
import styles from "./NotFound.module.css";

export default function NotFound() {
  return (
    <div className="page">
      <div className={`container ${styles.wrap}`}>
        <span className={`icon-chip icon-chip--amber ${styles.icon}`} aria-hidden="true"><LuGlasses /></span>
        <span className={styles.code}>Error 404</span>
        <h1>We couldn't find that page</h1>
        <p>The page you're looking for may have moved, or the link might be outdated.</p>
        <div className={styles.actions}>
          <Link to="/" className="btn btn-primary">
            <LuArrowLeft aria-hidden="true" />
            Back to Home
          </Link>
          <Link to="/shop" className="btn btn-outline">Shop Eyewear</Link>
        </div>
      </div>
    </div>
  );
}
