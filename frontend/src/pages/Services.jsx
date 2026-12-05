import { useEffect } from "react";
import { Link } from "react-router-dom";
import { LuArrowRight, LuCalendarCheck, LuClock, LuTag } from "react-icons/lu";
import { useClinicStore } from "../store/useClinicStore";
import { formatPrice } from "../utils/format";
import { getServiceIcon } from "../lib/icons";
import styles from "./Services.module.css";

export default function Services() {
  const services = useClinicStore((s) => s.services);
  const loading = useClinicStore((s) => s.loading);
  const error = useClinicStore((s) => s.error);
  const fetchClinic = useClinicStore((s) => s.fetchClinic);

  useEffect(() => {
    fetchClinic();
  }, [fetchClinic]);

  const showSkeletons = loading && services.length === 0;

  return (
    <div className="page">
      <section className="page-hero page-hero--center">
        <div className="container">
          <span className="eyebrow">Services</span>
          <h1>Our Ophthalmology Services</h1>
          <p>
            Full-spectrum eye care delivered by board-certified ophthalmologists and
            optometrists — from routine exams to specialized surgical treatment.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {error ? (
            <div className="card" style={{ padding: "var(--sp-8)", textAlign: "center" }}>
              <h3>We couldn't load our services</h3>
              <p style={{ color: "var(--text-secondary)", marginTop: "var(--sp-2)" }}>
                {error}
              </p>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ marginTop: "var(--sp-4)" }}
                onClick={() => fetchClinic({ force: true })}
              >
                Try Again
              </button>
            </div>
          ) : (
            <div className={styles.grid}>
              {showSkeletons
                ? Array.from({ length: 6 }).map((_, index) => (
                    <article
                      key={index}
                      className={`card ${styles.card}`}
                      aria-hidden="true"
                      style={{ opacity: 0.55 }}
                    >
                      <div className={`skeleton ${styles.iconWrap}`} />
                      <h3>Loading service</h3>
                      <p>Fetching the latest service details…</p>
                    </article>
                  ))
                : services.map((service) => {
                    const Icon = getServiceIcon(service);
                    return (
                      <article key={service.id} className={`card ${styles.card}`}>
                        <div className={styles.cardHead}>
                          <span className={`icon-chip ${styles.iconWrap}`} aria-hidden="true">
                            <Icon />
                          </span>
                          <h3>{service.name}</h3>
                        </div>
                        <p>{service.description}</p>
                        <div className={styles.cardFooter}>
                          <div className={styles.meta}>
                            {service.duration ? (
                              <span><LuClock aria-hidden="true" /> {service.duration}</span>
                            ) : null}
                            {service.priceFrom ? (
                              <span><LuTag aria-hidden="true" /> From {formatPrice(service.priceFrom)}</span>
                            ) : null}
                          </div>
                          <Link
                            to={`/book-appointment?service=${encodeURIComponent(service.id)}`}
                            className="btn btn-primary btn-sm"
                          >
                            <LuCalendarCheck aria-hidden="true" />
                            Book
                          </Link>
                        </div>
                      </article>
                    );
                  })}
            </div>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className={styles.helpBox}>
            <div>
              <h2>Not sure which service you need?</h2>
              <p>Start with a comprehensive eye exam — we'll recommend next steps from there.</p>
            </div>
            <Link to="/contact" className="btn btn-outline">
              Ask our team
              <LuArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
