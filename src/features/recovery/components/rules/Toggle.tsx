"use client";

type Props = {
  label: string;
  pressed: boolean;
  onChange: (next: boolean) => void;
};

/** Small on/off switch used on the Recovery Rules form. */
export function Toggle({ label, pressed, onChange }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={pressed}
      aria-label={label}
      onClick={() => onChange(!pressed)}
      className={`relative h-[26px] w-11 flex-none cursor-pointer rounded-full border-0 p-0 ${
        pressed ? "bg-blue-600" : "bg-slate"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute top-[3px] size-5 rounded-full bg-white shadow-[0_1px_2px_rgba(16,24,40,0.2)] transition-[left] ${
          pressed ? "left-[21px]" : "left-[3px]"
        }`}
      />
    </button>
  );
}
