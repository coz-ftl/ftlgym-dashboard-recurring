"use client";

import { formatRupiah } from "@/features/dashboard/format";
import { SAMPLE_PLAN, SAMPLE_PRICE, type MemberType, type Simulation } from "../simulation";

const MEMBER_TYPES: { id: MemberType; label: string }[] = [
  { id: "new", label: "New" },
  { id: "existing", label: "Existing active" },
  { id: "former", label: "Former" },
];

const dateInputClass =
  "h-10 w-full rounded-lg border border-field-border bg-white px-3 text-sm text-ink box-border";

/** Preview of one member's payment schedule under the rules being edited. Nothing is charged. */
export function BillingSimulation({
  simulation,
  dirty,
  memberType,
  registration,
  currentEnds,
  onMemberType,
  onRegistration,
  onCurrentEnds,
}: {
  simulation: Simulation;
  dirty: boolean;
  memberType: MemberType;
  registration: string;
  currentEnds: string;
  onMemberType: (next: MemberType) => void;
  onRegistration: (next: string) => void;
  onCurrentEnds: (next: string) => void;
}) {
  return (
    <aside
      aria-label="Billing simulation"
      className="box-border flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-white px-[22px] py-5 xl:sticky xl:top-20"
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 text-base font-bold">Billing simulation</h2>
          {dirty && (
            <span className="inline-flex h-6 items-center rounded-full bg-info-bg px-2.5 text-[11px] font-bold text-info">
              Previewing unsaved changes
            </span>
          )}
        </div>
        <p className="m-0 text-[13px] leading-5 text-slate">
          {SAMPLE_PLAN} · {formatRupiah(SAMPLE_PRICE)}/month (sample plan). Preview only — nothing is charged.
        </p>
      </div>

      <div
        role="group"
        aria-label="Member type"
        className="grid grid-cols-3 gap-1 rounded-[10px] bg-neutral-bg p-1"
      >
        {MEMBER_TYPES.map((type) => {
          const active = type.id === memberType;
          return (
            <button
              key={type.id}
              type="button"
              aria-pressed={active}
              onClick={() => onMemberType(type.id)}
              className={`h-9 cursor-pointer rounded-lg border-0 text-[13px] font-bold ${
                active ? "bg-white text-navy-900 shadow-[0_1px_2px_rgba(16,24,40,0.12)]" : "bg-transparent text-slate"
              }`}
            >
              {type.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="sim-registration" className="text-[13px] font-semibold text-heading">
            {simulation.registrationLabel}
          </label>
          <input
            id="sim-registration"
            type="date"
            value={registration}
            onChange={(e) => onRegistration(e.target.value)}
            className={dateInputClass}
          />
        </div>
        {memberType === "existing" && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="sim-ends" className="text-[13px] font-semibold text-heading">
              Current membership ends
            </label>
            <input
              id="sim-ends"
              type="date"
              value={currentEnds}
              onChange={(e) => onCurrentEnds(e.target.value)}
              className={dateInputClass}
            />
          </div>
        )}
      </div>

      {simulation.context && (
        <div className="rounded-[10px] bg-info-bg px-3.5 py-3 text-[13px] leading-5 font-medium text-info">
          {simulation.context}
        </div>
      )}

      <ul aria-label="Payment schedule" className="m-0 flex list-none flex-col p-0">
        {simulation.rows.map((row) => (
          <li
            key={row.key}
            className="grid grid-cols-[14px_minmax(0,1fr)_auto] items-start gap-3 border-t border-line-soft py-[11px]"
          >
            <span
              aria-hidden="true"
              className={`mt-1.5 size-2.5 rounded-full ${row.muted ? "bg-[#98a2b3]" : "bg-blue-600"}`}
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-bold">{row.date}</span>
                {row.tag && (
                  <span className="inline-flex h-5 items-center rounded-full bg-info-bg px-2 text-[11px] font-bold text-info">
                    {row.tag}
                  </span>
                )}
              </div>
              <span className="text-[13px] leading-5 text-heading">{row.label}</span>
              <span className="text-xs leading-4 text-slate">{row.covers}</span>
            </div>
            <span className="text-sm font-bold tabular-nums">{formatRupiah(row.amount)}</span>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-1 rounded-[10px] bg-canvas p-3.5">
          <span className="text-xs text-slate">Due at sign-up</span>
          <span className="text-xl font-extrabold tabular-nums">{formatRupiah(simulation.dueNow)}</span>
        </div>
        <div className="flex min-w-0 flex-col gap-1 rounded-[10px] bg-canvas p-3.5">
          <span className="text-xs text-slate">Price protected until</span>
          <span className="text-xl font-extrabold">{simulation.protectedUntil}</span>
          <span className="text-xs text-slate">36 months from start</span>
        </div>
      </div>

      <div className="rounded-[10px] bg-info-bg px-3 py-2.5 text-xs leading-[18px] font-semibold text-info">
        {simulation.commitment}
      </div>

      <div className="rounded-[10px] border border-dashed border-slate px-3.5 py-3 text-xs leading-[18px] text-heading">
        {simulation.assumption}
      </div>
    </aside>
  );
}
