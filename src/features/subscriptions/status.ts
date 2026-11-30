import type { PillTone } from "@/components/ui/StatusPill";

/**
 * The API sends the status as free text ("Active", "Stopped", "Hold", ...),
 * so the color is picked from the wording. Unknown words fall back to grey.
 * Add a line here when a new status shows up.
 */
export function statusTone(status: string): PillTone {
  const s = status.trim().toLowerCase();
  if (s === "active") return "success";
  if (/hold|grace|pending|retry|process/.test(s)) return "warning";
  if (/suspend|fail|terminat|cancel|expire|block/.test(s)) return "danger";
  return "neutral"; // e.g. "Stopped" (AutoPay turned off)
}
