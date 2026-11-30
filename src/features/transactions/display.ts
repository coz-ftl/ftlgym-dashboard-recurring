import type { PillTone } from "@/components/ui/StatusPill";
import { formatMonth } from "@/features/dashboard/format";
import type { Transaction } from "./types";

/**
 * The API sends status as free text ("Paid", "Failed", ...),
 * so the color is picked from the wording. Unknown words fall back to grey.
 */
export function paymentTone(status: string): PillTone {
  const s = status.trim().toLowerCase();
  if (s === "paid" || s === "recovered" || s === "succeeded" || s === "success") return "success";
  if (/process|pending|schedul/.test(s)) return "info";
  if (/fail|dispute|declin|error/.test(s)) return "danger";
  if (s === "refunded" || s === "cancelled" || s === "canceled") return "neutral";
  return "neutral";
}

export function reconciliationTone(status: string): PillTone {
  const s = status.trim().toLowerCase();
  if (s === "matched") return "success";
  if (s === "pending") return "warning";
  if (s === "unmatched") return "warning";
  return "neutral"; // e.g. "Not applicable" or empty
}

/** Method text for the table and CSV; "—" when the API did not send one. */
export function methodLabel(t: Pick<Transaction, "method">): string {
  return t.method || "—";
}

/** "First attempt" or "Attempt 2". */
export function attemptLabel(attempt: number): string {
  return attempt <= 1 ? "First attempt" : `Attempt ${attempt}`;
}

/** "2026-11-10" -> "Nov 2026". */
export function periodLabel(cycleDate: string): string {
  return cycleDate ? `${formatMonth(cycleDate)} ${cycleDate.slice(0, 4)}` : "—";
}
