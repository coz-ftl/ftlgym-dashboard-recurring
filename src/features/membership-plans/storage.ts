import type {
  MembershipPlan,
  MembershipPlanType,
  PlanStatus,
  ProtectionDuration,
  RegistryPlan,
} from "./types";

export const MEMBERSHIP_PLANS_STORAGE_KEY = "ftl-autopay-membership-plans";

/** Parse months from 36, "36", or legacy "36 months". */
export function asProtectionDuration(value: unknown): ProtectionDuration {
  if (typeof value === "number" && Number.isFinite(value)) {
    if (value === 12 || value === 24 || value === 36) return value;
  }
  const raw = String(value ?? "").trim().toLowerCase();
  const match = raw.match(/^(\d+)/);
  const n = match ? Number(match[1]) : NaN;
  if (n === 12 || n === 24 || n === 36) return n;
  return 36;
}

/** Drop legacy `id` (and any other unknown keys) so storage stays packageId-keyed. */
function normalizePlan(raw: Partial<MembershipPlan> & { id?: string }): MembershipPlan | null {
  const packageId = String(raw.packageId ?? "").trim();
  if (!packageId) return null;
  return {
    packageId,
    name: String(raw.name ?? "").trim() || packageId,
    code: String(raw.code ?? "").trim() || packageId,
    type: raw.type === "Ultra" ? "Ultra" : "Blue",
    price: Number(raw.price) || 0,
    autopayEnabled: raw.autopayEnabled !== false,
    protectionEnabled: raw.protectionEnabled !== false,
    protectionDuration: asProtectionDuration(raw.protectionDuration),
    status: (raw.status as PlanStatus) || "Draft",
    note: String(raw.note ?? ""),
    ...(raw.tableId ? { tableId: String(raw.tableId) } : {}),
    ...(raw.approvalId ? { approvalId: String(raw.approvalId) } : {}),
  };
}

/** Build an editable plan draft from a package picked in the registry. */
export function planFromRegistry(
  registry: RegistryPlan,
  options?: { status?: PlanStatus; note?: string },
): MembershipPlan {
  return {
    packageId: registry.packageId,
    name: registry.description || registry.title,
    code: registry.code,
    type: registry.type,
    price: registry.price,
    autopayEnabled: true,
    protectionEnabled: true,
    protectionDuration: 36,
    status: options?.status ?? "Draft",
    note: options?.note ?? "",
  };
}

function asPlanType(value: unknown): MembershipPlanType {
  return String(value).toLowerCase().includes("ultra") ? "Ultra" : "Blue";
}

/**
 * Build a Membership Plan row from a pending approvals `new_data` payload.
 * Pending rows from the API are the source of truth for “waiting approval”.
 */
export function planFromApprovalNewData(
  newData: Record<string, unknown>,
  options: { approvalId: string; dataKey?: string; note?: string },
): MembershipPlan | null {
  const packageId =
    String(newData.package_id ?? newData.packageId ?? options.dataKey ?? "").trim();
  if (!packageId) return null;

  const code = String(newData.code ?? newData.package_code ?? packageId).trim();
  const name = String(newData.name ?? newData.title ?? code).trim() || code;
  const autopay =
    newData.autopay_enabled !== undefined ? newData.autopay_enabled : newData.autopayEnabled;
  const protection =
    newData.protection_enabled !== undefined
      ? newData.protection_enabled
      : newData.protectionEnabled;
  const duration =
    newData.protection_duration_per_month !== undefined
      ? newData.protection_duration_per_month
      : newData.protection_duration !== undefined
        ? newData.protection_duration
        : newData.protectionDuration;

  return {
    packageId,
    name,
    code,
    type: asPlanType(newData.type),
    price: Number(newData.price) || 0,
    autopayEnabled: autopay !== false,
    protectionEnabled: protection !== false,
    protectionDuration: asProtectionDuration(duration),
    status: "Pending Approval",
    note: (options.note || String(newData.note ?? "") || "Awaiting approval").trim(),
    approvalId: options.approvalId,
  };
}

/**
 * Merge approved/configured plans with pending Membership Plan approvals.
 * Pending rows win for the same packageId (show as waiting approval).
 */
export function mergePlansWithPendingApprovals(
  configured: MembershipPlan[],
  pendingFromApi: MembershipPlan[],
): MembershipPlan[] {
  const configuredByPackage = new Map(configured.map((p) => [p.packageId, p]));
  const pendingIds = new Set(pendingFromApi.map((p) => p.packageId));
  const pending = pendingFromApi.map((p) => {
    const live = configuredByPackage.get(p.packageId);
    return live?.tableId && !p.tableId ? { ...p, tableId: live.tableId } : p;
  });
  const active = configured.filter((p) => !pendingIds.has(p.packageId));
  return [...pending, ...active];
}

export function loadConfiguredPlans(): MembershipPlan[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MEMBERSHIP_PLANS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Partial<MembershipPlan> & { id?: string }>;
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizePlan).filter((p): p is MembershipPlan => p !== null);
  } catch {
    return [];
  }
}

export function saveConfiguredPlans(plans: MembershipPlan[]): void {
  if (typeof window === "undefined") return;
  const cleaned = plans.map(normalizePlan).filter((p): p is MembershipPlan => p !== null);
  window.localStorage.setItem(MEMBERSHIP_PLANS_STORAGE_KEY, JSON.stringify(cleaned));
}

export function isProtectionDuration(value: unknown): value is ProtectionDuration {
  const n = typeof value === "number" ? value : Number(value);
  return n === 12 || n === 24 || n === 36;
}
