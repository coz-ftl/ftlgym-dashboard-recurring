"use client";

import { Toggle } from "./Toggle";

export type RuleRow =
  | {
      kind: "toggle";
      id: string;
      label: string;
      description: string;
      value: boolean;
      lock?: string;
      tag?: string;
      disabled?: boolean;
      onChange: (next: boolean) => void;
    }
  | {
      kind: "select";
      id: string;
      label: string;
      description: string;
      value: string;
      options: { value: string; label: string }[];
      tag?: string;
      disabled?: boolean;
      onChange: (next: string) => void;
    };

/** One card of recovery settings (Grace Period, Automatic Retry). */
export function RuleSection({
  title,
  description,
  tag,
  rows,
}: {
  title: string;
  description: string;
  tag?: string;
  rows: RuleRow[];
}) {
  return (
    <section className="flex min-w-0 flex-col rounded-xl border border-line bg-white px-[22px] py-5">
      <div className="flex flex-wrap items-start justify-between gap-2 pb-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="m-0 text-base leading-6 font-bold">{title}</h2>
          <p className="m-0 text-[13px] leading-5 text-slate">{description}</p>
        </div>
        {tag && (
          <span className="inline-flex h-6 items-center rounded-md border border-dashed border-slate bg-white px-2 text-[11px] font-bold text-heading">
            {tag}
          </span>
        )}
      </div>

      {rows.map((row) => (
        <div
          key={row.id}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line-soft py-3.5"
        >
          <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-semibold">{row.label}</span>
              {"tag" in row && row.tag && (
                <span className="inline-flex h-5 items-center rounded-md border border-dashed border-slate px-1.5 text-[11px] font-bold text-heading">
                  {row.tag}
                </span>
              )}
              {row.kind === "toggle" && row.lock && (
                <span className="inline-flex h-5 items-center rounded-md bg-neutral-bg px-1.5 text-[11px] font-bold text-heading">
                  {row.lock}
                </span>
              )}
            </div>
            <span className="text-xs leading-4 text-slate">{row.description}</span>
          </div>

          {row.kind === "toggle" ? (
            <Toggle label={row.label} pressed={row.value} onChange={row.onChange} disabled={row.disabled} />
          ) : (
            <select
              aria-label={row.label}
              value={row.value}
              disabled={row.disabled}
              onChange={(e) => row.onChange(e.target.value)}
              className="h-10 min-w-0 flex-[0_1_250px] rounded-lg border border-field-border bg-white px-2.5 text-[13px] text-ink disabled:bg-neutral-bg disabled:text-neutral"
            >
              {row.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
        </div>
      ))}
    </section>
  );
}

/** Helper so callers can build rows without repeating the union shape. */
export function toggleRow(
  partial: Omit<Extract<RuleRow, { kind: "toggle" }>, "kind">,
): RuleRow {
  return { kind: "toggle", ...partial };
}

export function selectRow(
  partial: Omit<Extract<RuleRow, { kind: "select" }>, "kind">,
): RuleRow {
  return { kind: "select", ...partial };
}
