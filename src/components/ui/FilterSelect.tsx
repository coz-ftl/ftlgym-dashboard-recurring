"use client";

export type FilterOption<T extends string> = { value: T; label: string };

type FilterSelectProps<T extends string> = {
  /** Accessible name (there is no visible label, the first option says what it filters). */
  label: string;
  value: T;
  options: FilterOption<T>[];
  onChange: (value: T) => void;
};

export function FilterSelect<T extends string>({ label, value, options, onChange }: FilterSelectProps<T>) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="h-10 rounded-lg border border-field-border bg-white px-2.5 text-[13px] text-ink"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
