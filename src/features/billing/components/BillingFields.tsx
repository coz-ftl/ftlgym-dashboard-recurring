"use client";

import type { ReactNode } from "react";
import { Toggle } from "@/features/recovery/components/rules/Toggle";

const controlClass =
  "h-10 w-full rounded-lg border border-field-border bg-white px-3 text-sm text-ink box-border";
const lockedClass = "bg-neutral-bg text-neutral";

/** Dashed tag used for assumptions that still need business approval ("A1"). */
export function AssumptionTag({ children, small = false }: { children: ReactNode; small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border border-dashed border-slate bg-white px-1.5 text-[11px] font-bold text-heading ${
        small ? "h-5" : "h-6 px-2"
      }`}
    >
      {children}
    </span>
  );
}

/** Card with a title, a short description and optional tag. */
export function BillingCard({
  title,
  description,
  tag,
  children,
}: {
  title: string;
  description: string;
  tag?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-white px-[22px] py-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="m-0 text-base leading-6 font-bold">{title}</h2>
          <p className="m-0 text-[13px] leading-5 text-slate">{description}</p>
        </div>
        {tag && <AssumptionTag>{tag}</AssumptionTag>}
      </div>
      {children}
    </section>
  );
}

/** Responsive grid of form fields inside a card. */
export function FieldGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4">{children}</div>;
}

function FieldShell({
  id,
  label,
  tag,
  hint,
  children,
}: {
  id: string;
  label: string;
  tag?: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <label htmlFor={id} className="text-[13px] font-semibold text-heading">
          {label}
        </label>
        {tag && <AssumptionTag small>{tag}</AssumptionTag>}
      </div>
      {children}
      <span className="text-xs leading-4 text-slate">{hint}</span>
    </div>
  );
}

export function SelectField({
  id,
  label,
  tag,
  hint,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  tag?: string;
  hint: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (next: string) => void;
}) {
  return (
    <FieldShell id={id} label={label} tag={tag} hint={hint}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={controlClass}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

/** A fixed rule shown for context; the release does not allow changing it. */
export function LockedField({
  id,
  label,
  hint,
  value,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
}) {
  return (
    <FieldShell id={id} label={label} hint={hint}>
      <select id={id} disabled className={`${controlClass} ${lockedClass}`}>
        <option>{value}</option>
      </select>
    </FieldShell>
  );
}

export function TextField({
  id,
  label,
  hint,
  type,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  type: "time" | "text";
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <FieldShell id={id} label={label} hint={hint}>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} className={controlClass} />
    </FieldShell>
  );
}

/** Number input with a fixed suffix, clamped to min/max when the field loses focus. */
export function NumberSuffixField({
  id,
  label,
  tag,
  hint,
  suffix,
  min,
  max,
  value,
  onChange,
  onCommit,
}: {
  id: string;
  label: string;
  tag?: string;
  hint: string;
  suffix: string;
  min: number;
  max: number;
  value: number;
  onChange: (next: number) => void;
  onCommit: () => void;
}) {
  return (
    <FieldShell id={id} label={label} tag={tag} hint={hint}>
      <div className="flex h-10 overflow-hidden rounded-lg border border-field-border box-border">
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          value={Number.isFinite(value) && value > 0 ? value : ""}
          onChange={(e) => onChange(parseInt(e.target.value, 10) || 0)}
          onBlur={onCommit}
          className="w-[68px] border-0 px-3 text-sm font-bold text-ink tabular-nums"
        />
        <span className="flex flex-1 items-center border-l border-field-border bg-field-bg px-3 text-[13px] text-slate">
          {suffix}
        </span>
      </div>
    </FieldShell>
  );
}

/** Switch row with a label and one line of help text. */
export function ToggleRow({
  label,
  description,
  value,
  onChange,
  bordered = true,
}: {
  label: string;
  description: string;
  value: boolean;
  onChange: (next: boolean) => void;
  bordered?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 py-3 ${bordered ? "border-t border-line-soft" : ""}`}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-xs leading-4 text-slate">{description}</span>
      </div>
      <Toggle label={label} pressed={value} onChange={onChange} />
    </div>
  );
}
