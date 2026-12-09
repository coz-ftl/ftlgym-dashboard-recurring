"use client";

type Tone = "success" | "info" | "warning" | "danger" | "neutral";

const TONE_STYLE: Record<Tone, string> = {
  success: "bg-success-bg text-success",
  info: "bg-info-bg text-info",
  warning: "bg-warning-bg text-warning",
  danger: "bg-danger-bg text-danger",
  neutral: "bg-neutral-bg text-neutral",
};

function StatusPill({ tone, children }: { tone: Tone; children: string }) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ${TONE_STYLE[tone]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

/** Health cards, from the design's sample data. Read-only. */
const HEALTH: { name: string; tone: Tone; status: string; detail: string }[] = [
  { name: "Payment Gateway", tone: "success", status: "Healthy", detail: "Latency 420 ms · checked 1 min ago" },
  {
    name: "GymMaster Integration",
    tone: "warning",
    status: "Sync Lag",
    detail: "Status sync 4 min behind · 3 activations pending",
  },
  {
    name: "Webhook Monitoring",
    tone: "success",
    status: "Healthy",
    detail: "99,8% delivered (24 h) · 3 duplicates ignored",
  },
  {
    name: "Membership Synchronization",
    tone: "success",
    status: "Healthy",
    detail: "Last full sync 02:30 · 0 conflicts",
  },
  { name: "Retry Queue", tone: "success", status: "Healthy", detail: "12 queued · next run 09:00" },
  { name: "Error Logs", tone: "warning", status: "Warning", detail: "5 errors in the last 24 h" },
];

/**
 * System Settings page.
 * Editable sections were removed; this release only shows integration health.
 */
export function SystemSettingsView() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3">
      {HEALTH.map((item) => (
        <div key={item.name} className="flex flex-col gap-2 rounded-xl border border-line bg-white px-[18px] py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold">{item.name}</span>
            <StatusPill tone={item.tone}>{item.status}</StatusPill>
          </div>
          <span className="text-xs leading-[17px] text-slate">{item.detail}</span>
        </div>
      ))}
    </div>
  );
}
