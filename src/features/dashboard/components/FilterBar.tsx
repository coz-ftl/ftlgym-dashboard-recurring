"use client";

import { FilterSelect } from "@/components/ui/FilterSelect";
import { membershipTypeOptions, rangeOptions, regionOptions } from "../filters";
import type {
  DashboardFilters,
  MembershipTypeFilter,
  RangeId,
  RegionFilter,
} from "../types";

type FilterBarProps = {
  filters: DashboardFilters;
  onChange: (filters: DashboardFilters) => void;
  onReset: () => void;
  isDefault: boolean;
  /** Extra controls shown after Reset, e.g. the Export button. */
  actions?: React.ReactNode;
};

export function FilterBar({ filters, onChange, onReset, isDefault, actions }: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterSelect<RangeId>
        label="Date range"
        value={filters.range}
        options={rangeOptions}
        onChange={(range) => onChange({ ...filters, range })}
      />
      <FilterSelect<RegionFilter>
        label="Club"
        value={filters.region}
        options={regionOptions}
        onChange={(region) => onChange({ ...filters, region })}
      />
      <FilterSelect<MembershipTypeFilter>
        label="Membership type"
        value={filters.membershipType}
        options={membershipTypeOptions}
        onChange={(membershipType) => onChange({ ...filters, membershipType })}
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
