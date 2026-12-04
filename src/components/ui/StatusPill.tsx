export type PillTone = "success" | "info" | "warning" | "danger" | "neutral";

const toneClass: Record<PillTone, string> = {
  success: " text-success",
  info: "text-info",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-neutral",
};

/** Small rounded status label with a colored dot (same look as the Design System status chips). */
export function StatusPill({ label, tone }: { label: string; tone: PillTone }) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5  px-2.5 text-xs font-semibold whitespace-nowrap ${toneClass[tone]}`}
    >
      {/* <span aria-hidden="true" className="size-1.5 rounded-full bg-current" /> */}
      {label}
    </span>
  );
}
