import { Badge } from "./ui/badge";
import { titleCase } from "../../lib/utils";

const TONES = {
  PENDING: "warning",
  REQUESTED: "warning",
  NEW: "warning",
  DRAFT: "neutral",
  CONFIRMED: "info",
  PROCESSING: "info",
  READ: "info",
  SHIPPED: "info",
  ACTIVE: "success",
  PAID: "success",
  DELIVERED: "success",
  COMPLETED: "success",
  REPLIED: "success",
  CANCELLED: "danger",
  REFUNDED: "danger",
  FAILED: "danger",
  NO_SHOW: "danger",
  ARCHIVED: "outline",
  ADMIN: "dark",
  STAFF: "info",
  CUSTOMER: "neutral",
};

export function StatusBadge({ value, label, className }) {
  if (!value) return <span className="text-xs text-ink-400">—</span>;
  const tone = TONES[String(value).toUpperCase()] ?? "neutral";
  return (
    <Badge tone={tone} className={className}>
      {label ?? titleCase(value)}
    </Badge>
  );
}
