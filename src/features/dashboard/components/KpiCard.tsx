import type { KpiCardData, KpiTone } from "../types";

const toneClass: Record<KpiTone, string> = {
  success: "text-success",
  danger: "text-danger",
  warning: "text-warning",
  neutral: "text-heading",
};

/** KPI tile: small label, large primary value, optional secondary line (amount / trend). */
export function KpiCard({ label, value, note, tone }: KpiCardData) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-white px-5 py-[18px]">
      <span className="text-[13px] leading-5 text-slate">{label}</span>
      <span className="text-[28px] leading-9 font-extrabold tracking-tight text-heading tabular-nums">
        {value}
      </span>
      {note && (
        <span className={`text-[13px] leading-5 font-semibold tabular-nums ${toneClass[tone]}`}>
          {note}
        </span>
      )}
    </div>
  );
}

const skeletonWidths = [
  { label: "w-[42%]", value: "w-[34%]", note: "w-[48%]" },
  { label: "w-[36%]", value: "w-[28%]", note: "w-[40%]" },
  { label: "w-[48%]", value: "w-[30%]", note: "w-[44%]" },
  { label: "w-[40%]", value: "w-[36%]", note: "w-[52%]" },
  { label: "w-[44%]", value: "w-[26%]", note: "w-[38%]" },
] as const;

/** Placeholder KPI tiles while badge figures load. */
export function KpiCardsSkeleton({ label = "Loading figures" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      {skeletonWidths.map((widths, i) => (
        <div
          key={i}
          className="flex flex-col gap-1 rounded-xl border border-line bg-white px-5 py-[18px]"
          style={{ animationDelay: `${i * 90}ms` }}
        >
          <div className={`ftl-skeleton h-4 rounded-md ${widths.label}`} style={{ animationDelay: `${i * 90}ms` }} />
          <div
            className={`ftl-skeleton mt-2 h-8 rounded-lg ${widths.value}`}
            style={{ animationDelay: `${i * 90 + 40}ms` }}
          />
          <div
            className={`ftl-skeleton mt-1 h-3.5 rounded-md ${widths.note}`}
            style={{ animationDelay: `${i * 90 + 80}ms` }}
          />
        </div>
      ))}
    </div>
  );
}
