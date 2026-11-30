import Link from "next/link";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDate, formatDateTime, formatRupiah } from "@/features/dashboard/format";
import { statusTone } from "../status";
import { buildTimeline } from "../timeline";
import type { SubscriptionDetail } from "../types";
import { ActivityTimeline } from "./ActivityTimeline";
import { InfoCard, type InfoRow } from "./InfoCard";

/** A short notice under the title when something needs attention. Returns null when all is normal. */
function buildNotice(d: SubscriptionDetail): { tone: "warning" | "neutral"; headline: string; detail: string } | null {
  const status = d.status.trim().toLowerCase();
  const retryText = `${d.usedRetries} of ${d.retries.length} payment retries ${status === "active" ? "used so far" : "were used"}.`;
  const note = d.note ? `Note: ${d.note}` : "";

  // The status comes first; retries are added as extra information.
  if (status === "hold") {
    const detail = [d.usedRetries > 0 ? retryText : "", note].filter(Boolean).join(" ");
    return { tone: "warning", headline: "This subscription is on hold.", detail };
  }
  if (status === "stopped") {
    const detail = [d.usedRetries > 0 ? retryText : "", note].filter(Boolean).join(" ");
    return { tone: "neutral", headline: "AutoPay has been stopped for this subscription.", detail };
  }
  if (d.usedRetries > 0) {
    const next = d.nextBilling ? `Next billing is ${formatDate(d.nextBilling)}.` : "";
    return {
      tone: "warning",
      headline: `${d.usedRetries} of ${d.retries.length} payment retries used so far.`,
      detail: [next, note].filter(Boolean).join(" "),
    };
  }
  return null;
}

export function SubscriptionDetailView({ detail: d }: { detail: SubscriptionDetail }) {
  const notice = buildNotice(d);

  const memberRows: InfoRow[] = [
    { label: "Member ID", value: d.memberId },
    { label: "GymMaster ID", value: d.gymmasterId },
    { label: "Name", value: d.memberName },
    { label: "Phone", value: d.phone },
    { label: "Home club", value: d.clubName },
    { label: "Club ID", value: d.clubId },
  ];

  const subscriptionRows: InfoRow[] = [
    { label: "Subscription ID", value: d.id },
    { label: "Package", value: d.packageTitle },
    { label: "Category", value: d.categoryTitle },
    { label: "Monthly price", value: formatRupiah(d.monthlyPrice) },
    { label: "Start date", value: d.startDate ? formatDate(d.startDate) : "" },
    { label: "Next billing date", value: d.nextBilling ? formatDate(d.nextBilling) : "None" },
    { label: "Cycles used", value: d.cyclesUsed },
    { label: "All cycles used", value: d.allCyclesUsed ? "Yes" : "No" },
    { label: "AutoPay status", value: d.status },
  ];

  const retryRows: InfoRow[] = [
    { label: "Retries used", value: `${d.usedRetries} of ${d.retries.length}` },
    ...d.retries.map((value, i) => ({
      label: `Retry ${i + 1}`,
      value: value ? (/^\d{4}-\d{2}-\d{2}/.test(value) ? formatDateTime(value) : value) : "Not used",
    })),
  ];

  const recordRows: InfoRow[] = [
    { label: "Cycle ID", value: d.cycleId },
    { label: "Package ID", value: d.packageId },
    { label: "Created", value: d.createdAt ? formatDateTime(d.createdAt) : "" },
    { label: "Created by", value: d.createdBy },
    { label: "Note", value: d.note },
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-2xl leading-8 font-bold [overflow-wrap:anywhere]">{d.memberName || "Subscription"}</h1>
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate">
          <span className="tabular-nums">
            Member {d.memberId} · Subscription {d.id}
          </span>
          <span>Status</span>
          <StatusPill label={d.status} tone={statusTone(d.status)} />
          <span>Payment retries</span>
          <StatusPill
            label={d.usedRetries > 0 ? `${d.usedRetries} used` : "None used"}
            tone={d.usedRetries > 0 ? "warning" : "neutral"}
          />
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl px-4 py-3.5 text-[13px] leading-5 ${
            notice.tone === "warning" ? "bg-warning-bg text-warning" : "bg-neutral-bg text-neutral"
          }`}
        >
          <svg
            className="mt-0.5 flex-none"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
          <span>
            <strong>{notice.headline}</strong>
            {notice.detail && ` ${notice.detail}`}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-start gap-5">
        <div className="grid min-w-0 flex-[999_1_600px] grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] items-start gap-4">
          <InfoCard title="Member information" rows={memberRows} />
          <InfoCard title="Subscription information" rows={subscriptionRows} />
          <InfoCard title="Payment retries" rows={retryRows} />
          <InfoCard title="Record information" rows={recordRows} />
        </div>
        <ActivityTimeline events={buildTimeline(d)} />
      </div>
    </>
  );
}

/** "Back to Subscriptions" link shown above the title. */
export function BackToSubscriptions() {
  return (
    <Link
      href="/subscriptions"
      className="inline-flex items-center gap-1.5 self-start text-[13px] font-semibold text-blue-600 hover:underline"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m15 18-6-6 6-6" />
      </svg>
      Subscriptions
    </Link>
  );
}
