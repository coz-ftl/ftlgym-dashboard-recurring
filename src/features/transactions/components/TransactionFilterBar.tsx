"use client";

import { FilterSelect, type FilterOption } from "@/components/ui/FilterSelect";
import { ExportButton } from "@/features/dashboard/components/ExportButton";
import type { TransactionExport } from "@/features/dashboard/export";
import { isDefaultFilters, rangeOptions } from "../filters";
import type { TransactionFilters } from "../types";

type Props = {
  filters: TransactionFilters;
  clubOptions: FilterOption<string>[];
  statusOptions: FilterOption<string>[];
  methodOptions: FilterOption<string>[];
  shown: number;
  total: number;
  /** Builds the CSV for the current filters (called only when Export is clicked). */
  buildExport: () => TransactionExport;
  onChange: (filters: TransactionFilters) => void;
  onReset: () => void;
};

export function TransactionFilterBar({
  filters,
  clubOptions,
  statusOptions,
  methodOptions,
  shown,
  total,
  buildExport,
  onChange,
  onReset,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="search"
        aria-label="Search transactions"
        placeholder="Search transaction, member or gateway ref"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className="h-10 max-w-[320px] flex-[1_1_260px] rounded-lg border border-field-border bg-white px-3 text-sm text-ink placeholder:text-slate"
      />
      <FilterSelect
        label="Date range"
        value={filters.range}
        options={rangeOptions}
        onChange={(range) => onChange({ ...filters, range })}
      />
      <FilterSelect
        label="Club"
        value={filters.club}
        options={clubOptions}
        onChange={(club) => onChange({ ...filters, club })}
      />
      <FilterSelect
        label="Payment status"
        value={filters.status}
        options={statusOptions}
        onChange={(status) => onChange({ ...filters, status })}
      />
      <FilterSelect
        label="Payment method"
        value={filters.method}
        options={methodOptions}
        onChange={(method) => onChange({ ...filters, method })}
      />
      <button
        type="button"
        onClick={onReset}
        disabled={isDefaultFilters(filters)}
        className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
      >
        Reset
      </button>
      <div className="ml-auto flex flex-wrap items-center gap-3">
        <span role="status" className="text-[13px] text-slate">
          {shown} of {total} transactions
        </span>
        <ExportButton build={buildExport} disabled={shown === 0} />
      </div>
    </div>
  );
}
