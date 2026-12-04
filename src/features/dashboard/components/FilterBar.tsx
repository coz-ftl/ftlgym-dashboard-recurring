"use client";

import { FilterSelect, type FilterOption } from "@/components/ui/FilterSelect";
import { MonthRangePicker, type MonthRange } from "@/components/ui/MonthRangePicker";
import { monthEnd, monthPresets, monthStart } from "../filters";
import type { ClubFilter, LiveFilters } from "../types";

type FilterBarProps = {
  filters: LiveFilters;
  onChange: (filters: LiveFilters) => void;
  onReset: () => void;
  isDefault: boolean;
  /** Today's date in Jakarta (YYYY-MM-DD); the quick ranges are counted from it. */
  today: string;
  /** Choices for the Club dropdown: "All clubs" plus the clubs in the data. */
  clubs: FilterOption<ClubFilter>[];
  /** Extra controls shown after Reset, e.g. the Export button. */
  actions?: React.ReactNode;
};

export function FilterBar({ filters, onChange, onReset, isDefault, today, clubs, actions }: FilterBarProps) {
  // The figures are monthly, so the picker works in whole months; the filter keeps full dates.
  const months: MonthRange = { from: filters.range.from.slice(0, 7), to: filters.range.to.slice(0, 7) };
  const presets = monthPresets(today).map(({ label, from, to }) => ({ label, range: { from, to } }));

  function changeRange(range: MonthRange) {
    onChange({ ...filters, range: { from: monthStart(range.from), to: monthEnd(range.to) } });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <MonthRangePicker label="Date range" value={months} onChange={changeRange} presets={presets} />
      <FilterSelect<ClubFilter>
        label="Club"
        value={filters.club}
        options={clubs}
        onChange={(club) => onChange({ ...filters, club })}
      />
      <button
        type="button"
        onClick={onReset}
        disabled={isDefault}
        className="h-10 rounded-lg border border-field-border bg-white px-3.5 text-sm font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white"
      >
        Reset
      </button>
      {actions}
    </div>
  );
}
