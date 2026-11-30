"use client";

import { FilterSelect, type FilterOption } from "@/components/ui/FilterSelect";
import { billingOptions, countByStatus, isDefaultFilters, retryOptions } from "../filters";
import type { SubscriptionFilters, SubscriptionRow } from "../types";

type Props = {
  rows: SubscriptionRow[];
  today: string;
  filters: SubscriptionFilters;
  /** Status labels found in the data, in the order the pills are shown. */
  statuses: string[];
  clubOptions: FilterOption<string>[];
  packageOptions: FilterOption<string>[];
  resultCount: number;
  onChange: (filters: SubscriptionFilters) => void;
  onReset: () => void;
};

export function SubscriptionFilterBar({
  rows,
  today,
  filters,
  statuses,
  clubOptions,
  packageOptions,
  resultCount,
  onChange,
  onReset,
}: Props) {
  const counts = countByStatus(rows, filters, today);
  const pills = [{ value: "all", label: "All" }, ...statuses.map((s) => ({ value: s, label: s }))];

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Quick filters" className="flex flex-wrap gap-2">
        {pills.map((pill) => {
          const selected = filters.status === pill.value;
          return (
            <button
              key={pill.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange({ ...filters, status: pill.value })}
              className={`h-9 rounded-full border px-3.5 text-[13px] font-semibold ${
                selected
                  ? "border-navy-900 bg-navy-900 text-white"
                  : "border-field-border bg-white text-heading hover:bg-field-bg"
              }`}
            >
              {pill.label} <span className="tabular-nums opacity-80">{counts[pill.value] ?? 0}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Search subscriptions"
          placeholder="Search name, phone, ID or club"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          className="h-10 max-w-[300px] flex-[1_1_240px] rounded-lg border border-field-border bg-white px-3 text-sm text-ink placeholder:text-slate"
        />
        <FilterSelect
          label="Club"
          value={filters.club}
          options={clubOptions}
          onChange={(club) => onChange({ ...filters, club })}
        />
        <FilterSelect
          label="Package"
          value={filters.packageTitle}
          options={packageOptions}
          onChange={(packageTitle) => onChange({ ...filters, packageTitle })}
        />
        <FilterSelect
          label="Payment retries"
          value={filters.retries}
          options={retryOptions}
          onChange={(retries) => onChange({ ...filters, retries })}
        />
        <FilterSelect
          label="Next billing date"
          value={filters.billing}
          options={billingOptions}
          onChange={(billing) => onChange({ ...filters, billing })}
        />
        <button
          type="button"
          onClick={onReset}
          disabled={isDefaultFilters(filters)}
          className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
        >
          Reset
        </button>
        <span role="status" className="ml-auto text-[13px] text-slate">
          {resultCount} of {rows.length} subscriptions
        </span>
      </div>
    </div>
  );
}
