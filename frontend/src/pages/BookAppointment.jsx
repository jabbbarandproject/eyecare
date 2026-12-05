import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuArrowRight,
  LuCalendarCheck,
  LuCircleAlert,
  LuCircleCheck,
  LuClock,
  LuGlasses,
  LuIdCard,
  LuMailCheck,
  LuPackageSearch,
} from "react-icons/lu";
import { appointmentsApi } from "../api/appointments.api";
import { getErrorMessage, getFieldErrors } from "../api/axiosClient";
import { useClinicStore } from "../store/useClinicStore";
import { formatTime } from "../utils/format";
import styles from "./BookAppointment.module.css";

const REASONS = [
  "Routine check-up",
  "Blurry or changing vision",
  "Eye pain or discomfort",
  "Follow-up on existing treatment",
  "New patient / first visit",
  "Other",
];

function getTodayPlusDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

function formatAppointmentDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function BookAppointment() {
  const [searchParams] = useSearchParams();
  const preselectedService = searchParams.get("service") || "";

  const services = useClinicStore((s) => s.services);
  const doctors = useClinicStore((s) => s.doctors);
  const loading = useClinicStore((s) => s.loading);
  const error = useClinicStore((s) => s.error);
  const fetchClinic = useClinicStore((s) => s.fetchClinic);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    date: "",
    time: "",
    serviceId: preselectedService,
    doctorId: "",
    reason: REASONS[0],
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null);

  useEffect(() => {
    fetchClinic();
  }, [fetchClinic]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: null }));
  }

  function validate() {
    const nextErrors = {};
    if (!form.fullName.trim()) nextErrors.fullName = "Full name is required.";

    const phoneDigits = form.phone.replace(/\D/g, "");
    if (!phoneDigits) nextErrors.phone = "Phone number is required.";
    else if (phoneDigits.length < 10) {
      nextErrors.phone = "Enter a valid phone number (at least 10 digits).";
    }

    if (!form.email.trim()) nextErrors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!form.date) nextErrors.date = "Please select a preferred date.";
    if (!form.time) nextErrors.time = "Please select a preferred time.";
    if (!form.serviceId) nextErrors.serviceId = "Please select a service.";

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
      const appointment = await appointmentsApi.create({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        date: form.date,
        time: form.time,
        serviceId: form.serviceId,
        doctorId: form.doctorId || undefined,
        reason: form.reason || undefined,
        notes: form.notes.trim() || undefined,
      });

      setConfirmed(appointment);
      toast.success("Appointment request received!");
    } catch (submitError) {
      const fieldErrors = getFieldErrors(submitError);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      toast.error(getErrorMessage(submitError, "Could not book the appointment."));
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmed) {
    return (
      <div className="page section">
        <div className="container">
          <div className={`card ${styles.successWrap}`}>
            <span className={styles.successIcon} aria-hidden="true"><LuCircleCheck /></span>
            <h2>Appointment request received</h2>
            <p>
              We've saved your request and a care coordinator will confirm your exact slot shortly.
            </p>
            <dl className={styles.detailBox}>
              <div><dt>Confirmation #</dt><dd>{confirmed.reference}</dd></div>
              <div><dt>Patient</dt><dd>{confirmed.fullName}</dd></div>
              <div><dt>Service</dt><dd>{confirmed.service?.name || "General Consultation"}</dd></div>
              <div><dt>Doctor</dt><dd>{confirmed.doctor?.name || "Earliest available"}</dd></div>
              <div>
                <dt>Preferred time</dt>
                <dd>{formatAppointmentDate(confirmed.date)} at {formatTime(confirmed.time)}</dd>
              </div>
            </dl>
            <div className={styles.successActions}>
              <Link
                to={`/track?appointment=${encodeURIComponent(confirmed.reference)}&email=${encodeURIComponent(confirmed.email ?? "")}`}
                className="btn btn-primary"
              >
                <LuPackageSearch aria-hidden="true" />
                Track Appointment
              </Link>
              <Link to="/shop" className="btn btn-outline">
                Browse Eyewear
                <LuArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="page-hero page-hero--center">
        <div className="container">
          <span className="eyebrow">Appointments</span>
          <h1>Book an Eye Exam</h1>
          <p>
            Tell us a bit about what you need and we'll match you with the right
            doctor and time slot.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className={styles.layout}>
            <form className={`card ${styles.formCard}`} onSubmit={handleSubmit} noValidate>
              {error && (
                <div className={styles.errorBanner} role="alert">
                  <LuCircleAlert aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="field-row">
                <div className="field">
                  <label htmlFor="fullName">Full Name *</label>
                  <input
                    id="fullName"
                    type="text"
                    value={form.fullName}
                    onChange={(event) => update("fullName", event.target.value)}
                    className={errors.fullName ? "has-error" : ""}
                    placeholder="Jane Doe"
                  />
                  {errors.fullName && <p className="field-error">{errors.fullName}</p>}
                </div>
                <div className="field">
                  <label htmlFor="phone">Phone Number *</label>
                  <input
                    id="phone"
                    type="tel"
                    value={form.phone}
                    onChange={(event) => update("phone", event.target.value)}
                    className={errors.phone ? "has-error" : ""}
                    placeholder="(555) 123-4567"
                  />
                  {errors.phone && <p className="field-error">{errors.phone}</p>}
                </div>
              </div>

              <div className="field">
                <label htmlFor="email">Email Address *</label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  className={errors.email ? "has-error" : ""}
                  placeholder="jane@example.com"
                />
                {errors.email && <p className="field-error">{errors.email}</p>}
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="date">Preferred Date *</label>
                  <input
                    id="date"
                    type="date"
                    min={getTodayPlusDays(0)}
                    max={getTodayPlusDays(90)}
                    value={form.date}
                    onChange={(event) => update("date", event.target.value)}
                    className={errors.date ? "has-error" : ""}
                  />
                  {errors.date && <p className="field-error">{errors.date}</p>}
                </div>
                <div className="field">
                  <label htmlFor="time">Preferred Time *</label>
                  <input
                    id="time"
                    type="time"
                    value={form.time}
                    onChange={(event) => update("time", event.target.value)}
                    className={errors.time ? "has-error" : ""}
                  />
                  {errors.time && <p className="field-error">{errors.time}</p>}
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="serviceId">Service *</label>
                  <select
                    id="serviceId"
                    value={form.serviceId}
                    onChange={(event) => update("serviceId", event.target.value)}
                    className={errors.serviceId ? "has-error" : ""}
                    disabled={loading && services.length === 0}
                  >
                    <option value="">
                      {loading && services.length === 0 ? "Loading services…" : "Select a service…"}
                    </option>
                    {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name}
                      </option>
                    ))}
                  </select>
                  {errors.serviceId && <p className="field-error">{errors.serviceId}</p>}
                </div>
                <div className="field">
                  <label htmlFor="doctorId">Preferred Doctor</label>
                  <select
                    id="doctorId"
                    value={form.doctorId}
                    onChange={(event) => update("doctorId", event.target.value)}
                    disabled={loading && doctors.length === 0}
                  >
                    <option value="">No preference (earliest available)</option>
                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="reason">Reason for Visit</label>
                <select
                  id="reason"
                  value={form.reason}
                  onChange={(event) => update("reason", event.target.value)}
                >
                  {REASONS.map((reason) => (
                    <option key={reason} value={reason}>{reason}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="notes">Additional Notes</label>
                <textarea
                  id="notes"
                  rows={4}
                  value={form.notes}
                  onChange={(event) => update("notes", event.target.value)}
                  placeholder="Anything else we should know before your visit?"
                />
              </div>

              <button type="submit" className="btn btn-accent btn-block btn-lg" disabled={submitting}>
                <LuCalendarCheck aria-hidden="true" />
                {submitting ? "Submitting…" : "Request Appointment"}
              </button>
            </form>

            <aside className={`card ${styles.sidebar}`}>
              <h3>What to expect</h3>
              <ul>
                <li>
                  <span className={styles.sideIcon} aria-hidden="true"><LuMailCheck /></span>
                  A care coordinator confirms your exact slot within 1 business day.
                </li>
                <li>
                  <span className={styles.sideIcon} aria-hidden="true"><LuIdCard /></span>
                  Bring a photo ID and your insurance card (if applicable).
                </li>
                <li>
                  <span className={styles.sideIcon} aria-hidden="true"><LuGlasses /></span>
                  Bring your current glasses or contact lens prescription, if any.
                </li>
                <li>
                  <span className={styles.sideIcon} aria-hidden="true"><LuClock /></span>
                  Most exams take 30–60 minutes depending on the service.
                </li>
              </ul>
              <Link to="/track" className={styles.sideLink}>
                Already booked? Track your appointment
                <LuArrowRight aria-hidden="true" />
              </Link>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
