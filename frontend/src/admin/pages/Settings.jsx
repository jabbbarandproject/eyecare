import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { RefreshCw, Save } from "lucide-react";
import { adminSettingsApi } from "../../api/admin";
import { getErrorMessage } from "../../api/axiosClient";
import { formatCurrency } from "../../lib/utils";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { FormField } from "../components/ui/form-field";
import { Input, Textarea } from "../components/ui/input";
import { ErrorState, LoadingState } from "../components/ui/states";
import { Switch } from "../components/ui/switch";

/**
 * Settings are stored as JSON per key on the backend. These are the keys the
 * storefront reads (GET /settings/public) and that checkout uses for totals.
 */
const DEFAULTS = {
  store: { name: "", email: "", phone: "", address: "", hours: "" },
  shipping: { fee: 9.95, freeThreshold: 150 },
  tax: { percent: 0 },
  payment: { cardEnabled: true, codEnabled: true },
  social: { instagram: "", facebook: "", linkedin: "" },
};

const text = (value) => (value === null || value === undefined ? "" : String(value));

function toForm(settings) {
  const store = { ...DEFAULTS.store, ...(settings?.store ?? {}) };
  const shipping = { ...DEFAULTS.shipping, ...(settings?.shipping ?? {}) };
  const tax = { ...DEFAULTS.tax, ...(settings?.tax ?? {}) };
  const payment = { ...DEFAULTS.payment, ...(settings?.payment ?? {}) };
  const social = { ...DEFAULTS.social, ...(settings?.social ?? {}) };
  return {
    store: Object.fromEntries(Object.entries(store).map(([key, value]) => [key, text(value)])),
    shipping: { fee: text(shipping.fee), freeThreshold: text(shipping.freeThreshold) },
    tax: { percent: text(tax.percent) },
    payment: { cardEnabled: payment.cardEnabled !== false, codEnabled: payment.codEnabled !== false },
    social: Object.fromEntries(Object.entries(social).map(([key, value]) => [key, text(value)])),
  };
}

function validate(form) {
  const errors = {};
  const isNonNegative = (value) => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;

  if (!form.store.name.trim()) errors["store.name"] = "Store name is required";
  if (form.store.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.store.email.trim())) {
    errors["store.email"] = "Enter a valid email address";
  }
  if (!isNonNegative(form.shipping.fee)) errors["shipping.fee"] = "Enter 0 or more";
  if (!isNonNegative(form.shipping.freeThreshold)) errors["shipping.freeThreshold"] = "Enter 0 or more";
  if (!isNonNegative(form.tax.percent) || Number(form.tax.percent) > 100) {
    errors["tax.percent"] = "Enter a percentage from 0 to 100";
  }
  if (!form.payment.cardEnabled && !form.payment.codEnabled) {
    errors["payment"] = "Keep at least one payment method on";
  }
  for (const [key, value] of Object.entries(form.social)) {
    if (value.trim() && !/^https?:\/\//i.test(value.trim())) {
      errors[`social.${key}`] = "Use a full link starting with https://";
    }
  }
  return errors;
}

function toPayload(form) {
  const trimAll = (group) =>
    Object.fromEntries(Object.entries(group).map(([key, value]) => [key, value.trim()]));
  return {
    store: trimAll(form.store),
    shipping: { fee: Number(form.shipping.fee), freeThreshold: Number(form.shipping.freeThreshold) },
    tax: { percent: Number(form.tax.percent) },
    payment: { ...form.payment },
    social: trimAll(form.social),
  };
}

export default function Settings() {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const settings = await adminSettingsApi.get();
      setForm(toForm(settings));
      setDirty(false);
      setErrors({});
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to load settings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function setField(group, key, value) {
    setForm((previous) => ({ ...previous, [group]: { ...previous[group], [key]: value } }));
    setDirty(true);
    const errorKey = group === "payment" ? "payment" : `${group}.${key}`;
    if (errors[errorKey]) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[errorKey];
        return next;
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      const saved = await adminSettingsApi.update(toPayload(form));
      setForm(toForm(saved));
      setDirty(false);
      toast.success("Settings saved.");
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to save settings."));
    } finally {
      setSaving(false);
    }
  }

  if (error) {
    return (
      <div className="space-y-5">
        <PageHeader eyebrow="Administration" title="Settings" />
        <Card>
          <ErrorState message={error} onRetry={load} />
        </Card>
      </div>
    );
  }

  if (loading || !form) {
    return (
      <div className="space-y-5">
        <PageHeader eyebrow="Administration" title="Settings" />
        <Card>
          <LoadingState label="Loading settings…" />
        </Card>
      </div>
    );
  }

  const fee = Number(form.shipping.fee);
  const threshold = Number(form.shipping.freeThreshold);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <PageHeader
        eyebrow="Administration"
        title="Settings"
        description="Store details, delivery charges, tax and payment options used by the storefront and checkout."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={saving}>
              <RefreshCw />
              Reload
            </Button>
            <Button type="submit" variant="accent" disabled={saving || !dirty}>
              <Save />
              {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
            </Button>
          </>
        }
      />

      <Section title="Store" description="Shown in the storefront footer and on the Contact page.">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Store name" htmlFor="store-name" required error={errors["store.name"]}>
            <Input id="store-name" value={form.store.name} onChange={(e) => setField("store", "name", e.target.value)} />
          </FormField>
          <FormField label="Email" htmlFor="store-email" error={errors["store.email"]}>
            <Input id="store-email" type="email" value={form.store.email} onChange={(e) => setField("store", "email", e.target.value)} />
          </FormField>
          <FormField label="Phone" htmlFor="store-phone">
            <Input id="store-phone" type="tel" value={form.store.phone} onChange={(e) => setField("store", "phone", e.target.value)} />
          </FormField>
          <FormField label="Opening hours" htmlFor="store-hours">
            <Input id="store-hours" value={form.store.hours} onChange={(e) => setField("store", "hours", e.target.value)} />
          </FormField>
        </div>
        <FormField label="Address" htmlFor="store-address">
          <Textarea id="store-address" rows={2} value={form.store.address} onChange={(e) => setField("store", "address", e.target.value)} />
        </FormField>
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section
          title="Delivery"
          description={
            Number.isFinite(fee) && Number.isFinite(threshold)
              ? `Orders under ${formatCurrency(threshold)} pay ${formatCurrency(fee)}; orders at or above it ship free.`
              : "Delivery charge and free-delivery threshold."
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Delivery fee (USD)" htmlFor="shipping-fee" error={errors["shipping.fee"]}>
              <Input id="shipping-fee" type="number" min="0" step="0.01" value={form.shipping.fee} onChange={(e) => setField("shipping", "fee", e.target.value)} />
            </FormField>
            <FormField label="Free delivery from (USD)" htmlFor="shipping-threshold" error={errors["shipping.freeThreshold"]}>
              <Input id="shipping-threshold" type="number" min="0" step="0.01" value={form.shipping.freeThreshold} onChange={(e) => setField("shipping", "freeThreshold", e.target.value)} />
            </FormField>
          </div>
        </Section>

        <Section title="Tax" description="Added to the order total after discounts. Use 0 for no tax.">
          <FormField label="Tax rate (%)" htmlFor="tax-percent" error={errors["tax.percent"]}>
            <Input id="tax-percent" type="number" min="0" max="100" step="0.01" value={form.tax.percent} onChange={(e) => setField("tax", "percent", e.target.value)} />
          </FormField>
        </Section>
      </div>

      <Section title="Payment methods" description="Which options shoppers see at checkout.">
        <div className="grid gap-3 sm:grid-cols-2">
          <ToggleRow
            title="Card (Paddle)"
            description="Secure card checkout by Paddle. Shown only once the Paddle keys are set on the server."
            checked={form.payment.cardEnabled}
            onChange={(value) => setField("payment", "cardEnabled", value)}
          />
          <ToggleRow
            title="Cash on delivery"
            description="Pay when the order arrives."
            checked={form.payment.codEnabled}
            onChange={(value) => setField("payment", "codEnabled", value)}
          />
        </div>
        {errors.payment ? <p className="text-xs font-semibold text-rose-600">{errors.payment}</p> : null}
      </Section>

      <Section title="Social links" description="Leave blank to hide a link.">
        <div className="grid gap-4 sm:grid-cols-3">
          {Object.keys(form.social).map((key) => (
            <FormField key={key} label={key.charAt(0).toUpperCase() + key.slice(1)} htmlFor={`social-${key}`} error={errors[`social.${key}`]}>
              <Input
                id={`social-${key}`}
                type="url"
                placeholder="https://"
                value={form.social[key]}
                onChange={(e) => setField("social", key, e.target.value)}
              />
            </FormField>
          ))}
        </div>
      </Section>
    </form>
  );
}

function Section({ title, description, children }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function ToggleRow({ title, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-solid border-sand-200 bg-sand-50/60 p-3">
      <div>
        <p className="text-sm font-semibold text-ink-900">{title}</p>
        <p className="text-xs text-ink-500">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </div>
  );
}
