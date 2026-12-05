import { Link } from "react-router-dom";
import {
  LuClock,
  LuFacebook,
  LuInstagram,
  LuLinkedin,
  LuMail,
  LuMapPin,
  LuPhone,
} from "react-icons/lu";
import Logo from "./Logo";
import { telHref, useSettingsStore } from "../store/useSettingsStore";
import styles from "./Footer.module.css";

const SOCIAL = [
  { key: "instagram", label: "Instagram", Icon: LuInstagram },
  { key: "facebook", label: "Facebook", Icon: LuFacebook },
  { key: "linkedin", label: "LinkedIn", Icon: LuLinkedin },
];

export default function Footer() {
  const store = useSettingsStore((s) => s.settings.store);
  const social = useSettingsStore((s) => s.settings.social);
  const socialLinks = SOCIAL.filter(({ key }) => social?.[key]);

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brandCol}>
          <Logo variant="light" />
          <p className={styles.tagline}>
            Premium ophthalmology care and designer eyewear — clear vision, inside and out.
          </p>
          {socialLinks.length ? (
            <div className={styles.social}>
              {socialLinks.map(({ key, label, Icon }) => (
                <a key={key} href={social[key]} target="_blank" rel="noreferrer" aria-label={label}>
                  <Icon aria-hidden="true" />
                </a>
              ))}
            </div>
          ) : null}
        </div>

        <div className={styles.col}>
          <h4>Clinic</h4>
          <ul>
            <li><Link to="/services">Services</Link></li>
            <li><Link to="/book-appointment">Book an Eye Exam</Link></li>
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/contact">Contact</Link></li>
          </ul>
        </div>

        <div className={styles.col}>
          <h4>Shop</h4>
          <ul>
            <li><Link to="/shop">All Eyewear</Link></li>
            <li><Link to="/cart">My Cart</Link></li>
            <li><Link to="/track">Track Order / Appointment</Link></li>
          </ul>
        </div>

        <div className={styles.col}>
          <h4>Visit</h4>
          <ul className={styles.contactList}>
            {store.address && (
              <li><LuMapPin aria-hidden="true" /><span>{store.address}</span></li>
            )}
            {store.phone && (
              <li><LuPhone aria-hidden="true" /><a href={telHref(store.phone)}>{store.phone}</a></li>
            )}
            {store.email && (
              <li><LuMail aria-hidden="true" /><a href={`mailto:${store.email}`}>{store.email}</a></li>
            )}
            {store.hours && (
              <li><LuClock aria-hidden="true" /><span>{store.hours}</span></li>
            )}
          </ul>
        </div>
      </div>

      <div className={`container ${styles.bottomBar}`}>
        <p>© {new Date().getFullYear()} {store.name || "Lumen Eye Care"}. All rights reserved.</p>
        <p className={styles.fineprint}>
          Information on this site is not a substitute for a professional eye exam.
        </p>
      </div>
    </footer>
  );
}
