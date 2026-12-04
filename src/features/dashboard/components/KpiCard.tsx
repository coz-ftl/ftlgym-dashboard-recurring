import type { KpiCardData, KpiTone } from "../types";

const toneClass: Record<KpiTone, string> = {
  success: "text-success",
  danger: "text-danger",
  warning: "text-warning",
  neutral: "text-slate",
};

export function KpiCard({ label, value, note, tone }: KpiCardData) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-white px-[18px] py-4">
      <span className="text-[13px] text-slate">{label}</span>
      <span className="text-[22px] leading-[30px] font-extrabold tabular-nums">{value}</span>
      {note && <span className={`text-xs font-semibold ${toneClass[tone]}`}>{note}</span>}
    </div>
  );
}
