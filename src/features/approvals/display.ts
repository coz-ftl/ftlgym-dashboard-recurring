import { formatDateTime, formatRupiah } from "@/features/dashboard/format";
import type { ApprovalRequest, ApprovalStatus } from "./types";

export function approvalStatusLabel(status: ApprovalStatus): string {
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Rejected";
  return "Pending Approval";
}

/** Title for list + detail header, e.g. "Insert · Membership Plan". */
export function approvalTypeTitle(request: ApprovalRequest): string {
  const type = request.approvalType
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return `${type} · ${request.moduleName}`;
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

/** Short subject line under the type title. */
export function approvalSubject(request: ApprovalRequest): string {
  const name = pickString(request.newData, ["name", "title", "package_title", "code", "package_code"]);
  if (name && request.dataKey) return `${name} · ${request.dataKey}`;
  if (name) return name;

  // Config / rules modules (Billing, Recovery, Price Protection, Eligibility, Cancellation) — summarize toggles.
  const data = request.newData;
  if (data && typeof data.protection_enabled === "boolean") {
    const parts = [
      data.protection_enabled ? "Protection on" : "Protection off",
      typeof data.protection_duration === "number"
        ? `${data.protection_duration} mo`
        : null,
    ].filter(Boolean);
    return parts.join(" · ");
  }
  if (data && typeof data.minimum_commitment === "number") {
    const parts = [
      `${data.minimum_commitment} mo commitment`,
      typeof data.show_payment_progress === "boolean"
        ? data.show_payment_progress
          ? "Progress on"
          : "Progress off"
        : null,
    ].filter(Boolean);
    return parts.join(" · ");
  }
  if (data && typeof data.new_registration === "boolean") {
    const open = [
      data.new_registration ? "New" : null,
      data.existing_registration ? "Existing" : null,
      data.former_registration ? "Former" : null,
    ].filter(Boolean);
    return open.length ? `Open · ${open.join(", ")}` : "All paths closed";
  }
  if (data && typeof data.proration_enabled === "boolean") {
    return data.proration_enabled ? "Proration on" : "Proration off";
  }
  if (data && typeof data.grace_enabled === "boolean") {
    return data.grace_enabled ? "Grace on" : "Grace off";
  }

  if (request.dataKey && request.dataKey !== "default") return `Key ${request.dataKey}`;
  return request.moduleName || request.tableName || "Configuration change";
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
  grace_enabled: "Grace period enabled",
  grace_end_day: "Grace end day",
  grace_access: "Access during grace",
  auto_retry: "Auto retry",
  retry_schedule: "Retry schedule",
  retry_time: "Retry time",
  proration_enabled: "Proration",
  daily_rate_basis: "Daily rate",
  rounding: "Rounding",
  extension_requests: "Protection extension requests",
  price_override_requests: "Monthly price override requests",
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
  status: "Status",
  note: "Note",
};

function humanizeKey(key: string): string {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  return key
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const BILLING_VALUE_LABELS: Record<string, Record<string, string>> = {
  daily_rate_basis: {
    dim: "Monthly price ÷ days in that month",
    d30: "Monthly price ÷ 30",
  },
  rounding: {
    r100: "Nearest Rp100",
    r1000: "Nearest Rp1.000",
    none: "No rounding",
  },
};

/** Format a single old/new field for the compare table. */
export function formatCompareValue(key: string, value: unknown): string {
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
  if (typeof value === "string") {
    const mapped = BILLING_VALUE_LABELS[key]?.[value.trim()];
    if (mapped) return mapped;
    return value.trim() || "—";
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export type ApprovalCompareRow = {
  key: string;
  label: string;
  previous: string;
  requested: string;
  changed: boolean;
};

/** Field-by-field previous vs requested rows for the compare table. */
export function buildCompareRows(request: ApprovalRequest): ApprovalCompareRow[] {
  const oldData = request.oldData ?? {};
  const newData = request.newData ?? {};
  const keys = [...new Set([...Object.keys(oldData), ...Object.keys(newData)])];

  // Prefer a stable, readable order for membership-plan shaped payloads.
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
    "grace_enabled",
    "grace_end_day",
    "grace_access",
    "auto_retry",
    "retry_schedule",
    "retry_time",
    "proration_enabled",
    "daily_rate_basis",
    "rounding",
    "protection_enabled",
    "protection_duration",
    "extension_requests",
    "price_override_requests",
    "new_registration",
    "existing_registration",
    "former_registration",
    "duplicate_check",
    "blacklist_check",
    "id_verification",
    "minimum_commitment",
    "cancellation_admin_fee",
    "cancel_button",
    "show_payment_progress",
    "confirmation_required",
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
    const requested = formatCompareValue(key, newData[key]);
    const hadOld = Object.prototype.hasOwnProperty.call(oldData, key);
    const hadNew = Object.prototype.hasOwnProperty.call(newData, key);
    return {
      key,
      label: humanizeKey(key),
      previous: hadOld ? previous : "—",
      requested: hadNew ? requested : "—",
      changed: !hadOld || !hadNew || previous !== requested,
    };
  });
}

export function approvalRequesterLine(request: ApprovalRequest): string {
  if (request.createdAt) {
    return `${request.createdBy} · ${formatDateTime(request.createdAt)}`;
  }
  return request.createdBy;
}

export type ApprovalHistoryItem = {
  title: string;
  when: string;
  tone: "info" | "success" | "warning" | "danger";
};

export function approvalHistory(request: ApprovalRequest): ApprovalHistoryItem[] {
  const items: ApprovalHistoryItem[] = [
    {
      title: `Submitted by ${request.createdBy}`,
      when: request.createdAt ? formatDateTime(request.createdAt) : "—",
      tone: "info",
    },
  ];

  if (request.status === "pending") {
    items.push({
      title: "Waiting for decision",
      when: "—",
      tone: "warning",
    });
    return items;
  }

  const verb = request.status === "approved" ? "Approved" : "Rejected";
  items.push({
    title: `${verb} by ${request.approvedBy}`,
    when: request.approvedAt ? formatDateTime(request.approvedAt) : "—",
    tone: request.status === "approved" ? "success" : "danger",
  });
  return items;
}

