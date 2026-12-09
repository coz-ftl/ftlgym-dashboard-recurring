"use client";

type ToastTone = "success" | "error" | "warning";

type Props = {
  message: string;
  /** Defaults to success (green check). Use error/warning for failures. */
  tone?: ToastTone;
};

const TONE: Record<
  ToastTone,
  { stroke: string; icon: "check" | "alert" }
> = {
  success: { stroke: "#7EE2A8", icon: "check" },
  error: { stroke: "#FDA29B", icon: "alert" },
  warning: { stroke: "#FEC84B", icon: "alert" },
};

/** Short confirmation toast (top-right), same idea as the prototype. */
export function RecoveryToast({ message, tone = "success" }: Props) {
  if (!message) return null;
  const style = TONE[tone];

  return (
    <div
      role="status"
      className="fixed top-20 right-8 z-30 flex max-w-[380px] items-center gap-2.5 rounded-[10px] bg-navy-900 px-4 py-3 text-[13px] leading-5 text-white shadow-[0_12px_24px_rgba(16,24,40,0.2)]"
    >
      <svg
        className="flex-none"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke={style.stroke}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {style.icon === "check" ? (
          <path d="M5 12l5 5L20 7" />
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </>
        )}
      </svg>
      <span>{message}</span>
    </div>
  );
}
