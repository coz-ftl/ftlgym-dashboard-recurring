"use client";

import { useEffect, useId, useRef, useState } from "react";

/** Months as "YYYY-MM". `from` is never after `to`. */
export type MonthRange = { from: string; to: string };
export type MonthRangePreset = { label: string; range: MonthRange };

type Props = {
  /** Accessible name of the button, e.g. "Date range". */
  label: string;
  value: MonthRange;
  onChange: (range: MonthRange) => void;
  /** Quick choices shown beside the month grid. */
  presets?: MonthRangePreset[];
  /** When true, one click selects that month only (from === to). */
  singleMonth?: boolean;
};

// Written out by hand so the server and the browser always print the same text.
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function monthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return `${SHORT[month - 1]} ${year}`;
}

/** "Nov 2026" or "Oct 2026 – Dec 2026". */
export function rangeLabel(range: MonthRange): string {
  return range.from === range.to
    ? monthLabel(range.from)
    : `${monthLabel(range.from)} – ${monthLabel(range.to)}`;
}

const arrowButton =
  "flex size-8 items-center justify-center rounded-lg border border-field-border bg-white text-heading hover:bg-field-bg";

/**
 * Pick months: open the panel and choose a range (or a single month when `singleMonth`).
 * Use the arrows to change year, or a preset for the usual ranges.
 */
export function MonthRangePicker({ label, value, onChange, presets = [], singleMonth = false }: Props) {
  const [open, setOpen] = useState(false);
  /** The year whose months are shown in the grid. */
  const [year, setYear] = useState(() => Number(value.from.slice(0, 4)));
  /** First month clicked while the user is choosing the last one (range mode only). */
  const [anchor, setAnchor] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function closePanel() {
      setOpen(false);
      setAnchor(null);
      setHover(null);
    }
    const onMouseDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closePanel();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePanel();
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (open) {
      setOpen(false);
      setAnchor(null);
      setHover(null);
      return;
    }
    setYear(Number(value.from.slice(0, 4)));
    setOpen(true);
  }

  function apply(range: MonthRange) {
    const next = singleMonth
      ? { from: range.from, to: range.from }
      : range.from <= range.to
        ? range
        : { from: range.to, to: range.from };
    onChange(next);
    setOpen(false);
    setAnchor(null);
    setHover(null);
  }

  function pick(key: string) {
    if (singleMonth) {
      apply({ from: key, to: key });
      return;
    }
    if (anchor === null) {
      setAnchor(key);
      return;
    }
    apply(key < anchor ? { from: key, to: anchor } : { from: anchor, to: key });
  }

  // While choosing the last month, preview the range under the pointer.
  const preview: MonthRange = singleMonth
    ? value
    : anchor === null
      ? value
      : { from: hover && hover < anchor ? hover : anchor, to: hover && hover > anchor ? hover : anchor };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={`${label}: ${rangeLabel(value)}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-field-border bg-white px-3 text-[13px] font-semibold text-ink hover:bg-field-bg"
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-slate"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
        {rangeLabel(value)}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={label}
          className="absolute top-full left-0 z-30 mt-1.5 flex max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-xl border border-line bg-white p-3 shadow-[0_12px_32px_rgba(16,24,40,0.16)] sm:flex-row"
        >
          {presets.length > 0 && (
            <div className="flex flex-row flex-wrap gap-1 sm:w-[150px] sm:flex-col sm:border-r sm:border-line-soft sm:pr-3">
              {presets.map((preset) => {
                const active = preset.range.from === value.from && preset.range.to === value.to;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => apply(preset.range)}
                    aria-pressed={active}
                    className={`rounded-lg px-2.5 py-1.5 text-left text-[13px] whitespace-nowrap ${
                      active
                        ? "bg-blue-50 font-bold text-blue-600"
                        : "font-medium text-heading hover:bg-field-bg"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex w-[264px] max-w-full flex-col gap-2">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setYear((y) => y - 1)}
                aria-label="Previous year"
                className={arrowButton}
              >
                ‹
              </button>
              <span className="text-sm font-bold tabular-nums">{year}</span>
              <button
                type="button"
                onClick={() => setYear((y) => y + 1)}
                aria-label="Next year"
                className={arrowButton}
              >
                ›
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1" onMouseLeave={() => setHover(null)}>
              {SHORT.map((name, index) => {
                const key = `${year}-${String(index + 1).padStart(2, "0")}`;
                const edge = key === preview.from || key === preview.to;
                const inside = key >= preview.from && key <= preview.to;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => pick(key)}
                    onMouseEnter={() => setHover(key)}
                    aria-label={`${FULL[index]} ${year}`}
                    aria-pressed={inside}
                    className={`h-9 rounded-md text-[13px] font-semibold ${
                      edge
                        ? "bg-blue-600 text-white"
                        : inside
                          ? "bg-blue-50 text-blue-600"
                          : "text-heading hover:bg-field-bg"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            <p className="m-0 text-xs leading-[18px] text-slate">
              {singleMonth
                ? "Pick one month."
                : anchor === null
                  ? "Pick the first month, then the last month."
                  : `From ${monthLabel(anchor)}. Now pick the last month.`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
