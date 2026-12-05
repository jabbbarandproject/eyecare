import { useState } from "react";
import toast from "react-hot-toast";
import { LuCircleCheck, LuClock, LuExternalLink, LuMail, LuMap, LuMapPin, LuPhone, LuSend } from "react-icons/lu";
import { contactApi } from "../api/contact.api";
import { getErrorMessage, getFieldErrors } from "../api/axiosClient";
import { telHref, useSettingsStore } from "../store/useSettingsStore";
import styles from "./Contact.module.css";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const store = useSettingsStore((s) => s.settings.store);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: null }));
  }

  function validate() {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Name is required.";
    if (!form.email.trim()) nextErrors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      nextErrors.message = "Message should be at least 10 characters.";
    }
    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);

    try {
      await contactApi.create({
        name: form.name.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
      });

      setSent(true);
      setForm({ name: "", email: "", message: "" });
      toast.success("Message sent! We'll be in touch soon.");
    } catch (submitError) {
      const fieldErrors = getFieldErrors(submitError);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      toast.error(getErrorMessage(submitError, "Could not send your message."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <section className="page-hero page-hero--center">
        <div className="container">
          <span className="eyebrow">Get in Touch</span>
          <h1>Contact Lumen Eye Care</h1>
          <p>Questions about an appointment, an order, or insurance? We're happy to help.</p>
        </div>
      </section>

      <section className="section">
      <div className="container">

        <div className={styles.layout}>
          <div>
            <div className={`card ${styles.infoCard}`}>
              <div className={styles.infoRow}>
                <span className="icon-chip" aria-hidden="true"><LuMapPin /></span>
                <div>
                  <h4>Address</h4>
                  <p>{store.address || "—"}</p>
                </div>
              </div>
              <div className={styles.infoRow}>
                <span className="icon-chip" aria-hidden="true"><LuPhone /></span>
                <div>
                  <h4>Phone</h4>
                  {store.phone ? <a href={telHref(store.phone)}>{store.phone}</a> : <p>—</p>}
                </div>
              </div>
              <div className={styles.infoRow}>
                <span className="icon-chip" aria-hidden="true"><LuMail /></span>
                <div>
                  <h4>Email</h4>
                  {store.email ? <a href={`mailto:${store.email}`}>{store.email}</a> : <p>—</p>}
                </div>
              </div>
              <div className={styles.infoRow}>
                <span className="icon-chip" aria-hidden="true"><LuClock /></span>
                <div>
                  <h4>Hours</h4>
                  <p>{store.hours || "—"}</p>
                </div>
              </div>
            </div>

            {store.address ? (
              <a
                className={`card ${styles.mapCard}`}
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.address)}`}
                target="_blank"
                rel="noreferrer"
              >
                <span className={`icon-chip icon-chip--amber ${styles.mapIcon}`} aria-hidden="true"><LuMap /></span>
                <span>
                  <strong>Get directions</strong>
                  <small>Open the clinic location in Google Maps</small>
                </span>
                <LuExternalLink className={styles.mapArrow} aria-hidden="true" />
              </a>
            ) : null}
          </div>

          <form className={`card ${styles.formCard}`} onSubmit={handleSubmit} noValidate>
            <h2 className={styles.formTitle}>Send us a message</h2>
            {sent && (
              <div className={styles.sentBanner} role="status">
                <LuCircleCheck aria-hidden="true" />
                <span>Thanks for reaching out — our team typically replies within one business day.</span>
              </div>
            )}

            <div className="field">
              <label htmlFor="name">Your Name *</label>
              <input
                id="name"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                className={errors.name ? "has-error" : ""}
              />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>

            <div className="field">
              <label htmlFor="email">Email Address *</label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                className={errors.email ? "has-error" : ""}
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>

            <div className="field">
              <label htmlFor="message">Message *</label>
              <textarea
                id="message"
                rows={6}
                value={form.message}
                onChange={(event) => update("message", event.target.value)}
                className={errors.message ? "has-error" : ""}
                placeholder="How can we help?"
              />
              {errors.message && <p className="field-error">{errors.message}</p>}
            </div>

            <button type="submit" className="btn btn-accent btn-block btn-lg" disabled={submitting}>
              <LuSend aria-hidden="true" />
              {submitting ? "Sending…" : "Send Message"}
            </button>
          </form>
        </div>
      </div>
      </section>
    </div>
  );
}
