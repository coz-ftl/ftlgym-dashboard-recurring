import { formatRupiah } from "@/features/dashboard/format";
import type { AuditLogEntry } from "./types";

/** Title for list + detail header, e.g. "Approval Reject · Membership Plan". */
export function auditActionTitle(entry: AuditLogEntry): string {
  const type = entry.actionType
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return `${type} · ${entry.moduleName}`;
}

function pickString(data: Record<string, unknown> | null, keys: string[]): string | null {
  if (!data) return null;
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return null;
}

/** Short subject line under the action title. */
export function auditSubject(entry: AuditLogEntry): string {
  const name = pickString(entry.newData, ["name", "title", "package_title", "code", "package_code"]);
  if (name && entry.dataKey) return `${name} · ${entry.dataKey}`;
  if (name) return name;
  if (entry.dataKey) return `Key ${entry.dataKey}`;
  return entry.tableName || "Configuration change";
}

const FIELD_LABELS: Record<string, string> = {
  package_id: "Package ID",
  packageId: "Package ID",
  name: "Plan name",
  code: "Plan code",
  type: "Membership type",
  price: "Monthly price",
  autopay_enabled: "AutoPay enabled",
  autopayEnabled: "AutoPay enabled",
  protection_enabled: "Price protection",
  protectionEnabled: "Price protection",
  protection_duration_per_month: "Protection duration (months)",
  protection_duration: "Protection duration (months)",
  protectionDuration: "Protection duration (months)",
  new_registration: "New members registration",
  existing_registration: "Existing members registration",
  former_registration: "Former members registration",
  duplicate_check: "Duplicate account check",
  blacklist_check: "Blacklist check",
  id_verification: "ID verification",
  minimum_commitment: "Minimum commitment",
  cancellation_admin_fee: "Cancellation admin fee",
  cancel_button: "Cancel button (after months)",
  show_payment_progress: "Show payment progress",
  confirmation_required: "Confirmation required",
};

function humanizeKey(key: string): string {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  return key
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCompareValue(key: string, value: unknown): string {
  if (value == null) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (
    key === "price" ||
    key === "outstanding" ||
    key === "amount" ||
    key === "monthly_price" ||
    key === "cancellation_admin_fee"
  ) {
    if (typeof value === "number" && Number.isFinite(value)) return formatRupiah(value);
    if (typeof value === "string" && value.trim() && !Number.isNaN(Number(value))) {
      return formatRupiah(Number(value));
    }
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string") return value.trim() || "—";
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export type AuditCompareRow = {
  key: string;
  label: string;
  previous: string;
  next: string;
  changed: boolean;
};

/** Field-by-field previous vs new rows for the detail table. */
export function buildAuditCompareRows(entry: AuditLogEntry): AuditCompareRow[] {
  const oldData = entry.oldData ?? {};
  const newData = entry.newData ?? {};
  const keys = [...new Set([...Object.keys(oldData), ...Object.keys(newData)])];

  const preferred = [
    "name",
    "code",
    "type",
    "price",
    "autopay_enabled",
    "autopayEnabled",
    "protection_enabled",
    "protectionEnabled",
    "protection_duration_per_month",
    "protection_duration",
    "protectionDuration",
    "package_id",
    "packageId",
  ];
  keys.sort((a, b) => {
    const ai = preferred.indexOf(a);
    const bi = preferred.indexOf(b);
    if (ai === -1 && bi === -1) return a.localeCompare(b);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  return keys.map((key) => {
    const previous = formatCompareValue(key, oldData[key]);
    const next = formatCompareValue(key, newData[key]);
    const hadOld = Object.prototype.hasOwnProperty.call(oldData, key);
    const hadNew = Object.prototype.hasOwnProperty.call(newData, key);
    return {
      key,
      label: humanizeKey(key),
      previous: hadOld ? previous : "—",
      next: hadNew ? next : "—",
      changed: !hadOld || !hadNew || previous !== next,
    };
  });
}
