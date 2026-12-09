"use client";

import { FilterSelect, type FilterOption } from "@/components/ui/FilterSelect";
import { MonthRangePicker, type MonthRange } from "@/components/ui/MonthRangePicker";
import { monthEnd, monthPresetsSingle, monthStart } from "../filters";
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
  // Dashboard badges load one month at a time (API timeouts on wider windows).
  const monthKey = filters.range.from.slice(0, 7);
  const months: MonthRange = { from: monthKey, to: monthKey };
  const presets = monthPresetsSingle(today).map(({ label, from, to }) => ({
    label,
    range: { from, to },
  }));

  function changeMonth(range: MonthRange) {
    const month = range.from.slice(0, 7);
    onChange({
      ...filters,
      range: { from: monthStart(month), to: monthEnd(month) },
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <MonthRangePicker
        label="Month"
        value={months}
        onChange={changeMonth}
        presets={presets}
        singleMonth
      />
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
