"use client";

/** Short confirmation toast (top-right), same idea as the prototype. */
export function RecoveryToast({ message }: { message: string }) {
  if (!message) return null;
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
        stroke="#7EE2A8"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12l5 5L20 7" />
      </svg>
      <span>{message}</span>
    </div>
  );
}
