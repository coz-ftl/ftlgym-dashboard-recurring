import type { PillTone } from "@/components/ui/StatusPill";
import type { EventTone, PaymentStatus, ReconciliationStatus, Transaction } from "./types";

export const paymentTone: Record<PaymentStatus, PillTone> = {
  Paid: "success",
  Failed: "danger",
  Processing: "info",
  Refunded: "neutral",
  Disputed: "danger",
};

export const reconciliationTone: Record<ReconciliationStatus, PillTone> = {
  Matched: "success",
  Pending: "warning",
  Unmatched: "warning",
  "Not applicable": "neutral",
};

/** Dot color of an event in the detail panel. */
export const eventDot: Record<EventTone, string> = {
  success: "bg-success",
  danger: "bg-danger",
  warning: "bg-warning",
  info: "bg-info",
};

/** "Visa •••• 2208" */
export function methodLabel(t: Pick<Transaction, "cardBrand" | "cardLast4">): string {
  return `${t.cardBrand} •••• ${t.cardLast4}`;
}
