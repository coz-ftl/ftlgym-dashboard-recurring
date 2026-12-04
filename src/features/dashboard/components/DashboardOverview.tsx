"use client";

import { useMemo, useState } from "react";
import { buildKpiCards, buildMonthlyPoints, clubOptions, type BadgesBreakdown } from "../badges";
import { charges, subscriptions } from "../data";
import { buildTransactionExport } from "../export";
import { defaultFilters, liveDefaults } from "../filters";
import { summarize } from "../summary";
import type { LiveFilters } from "../types";
import { ExportButton } from "./ExportButton";
import { FilterBar } from "./FilterBar";
import { KpiCard } from "./KpiCard";
import { RevenueChart } from "./RevenueChart";
import { SuccessRateChart } from "./SuccessRateChart";

type Props = {
  /** The monthly breakdown from the API, or null when it could not be loaded. */
  badges: BadgesBreakdown | null;
  /** Today's date in Jakarta (YYYY-MM-DD), from the server. */
  today: string;
  /** Shown above the figures when the newest refresh failed. */
  figuresNotice?: React.ReactNode;
  /** Shown instead of the figures when they could not be loaded. */
  figuresError?: React.ReactNode;
  /** The two list cards (Recent transactions, Members requiring attention), loaded on the server. */
  lists: React.ReactNode;
};

/**
 * Data flow on this page:
 *   API breakdown (badges)  ->  filters (state below)  ->  buildKpiCards() / buildMonthlyPoints()
 *                           ->  KPI cards + charts
 * The KPI cards and charts follow the date range and club filters. Membership type has no data
 * in the API yet, so it does not change the figures.
 */
export function DashboardOverview({ badges, today, figuresNotice, figuresError, lists }: Props) {
  // Starts on the current month (by Jakarta's date from the server) with all clubs.
  const defaults = useMemo(() => liveDefaults(today), [today]);
  const [filters, setFilters] = useState<LiveFilters>(defaults);

  const cards = useMemo(
    () => (badges ? buildKpiCards(badges.items, badges.totals, filters) : []),
    [badges, filters],
  );
  const clubs = useMemo(
    () => (badges ? clubOptions(badges.items) : [{ value: "all", label: "All clubs" }]),
    [badges],
  );
  const trend = useMemo(
    () => (badges ? buildMonthlyPoints(badges.items, filters, today) : []),
    [badges, filters, today],
  );

  // The export still uses the dummy transactions (and the dummy default filters) until the
  // transactions API is wired to it, so it does not follow the filters above.
  const summary = useMemo(() => summarize(subscriptions, charges, defaultFilters), []);

  const isDefault =
    filters.range.from === defaults.range.from &&
    filters.range.to === defaults.range.to &&
    filters.club === defaults.club;

  return (
    <div className="flex flex-col gap-4">
      <FilterBar
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(defaults)}
        isDefault={isDefault}
        today={today}
        clubs={clubs}
        actions={
          <ExportButton
            build={() => buildTransactionExport(subscriptions, charges, defaultFilters)}
            disabled={summary.chargeCount === 0}
          />
        }
      />

      <p className="m-0 text-xs leading-[18px] text-slate">
        The KPI cards and charts follow the date range (whole months) and club filters. Member counts are all-club totals for
        2026 and are only shown with All clubs. Recent transactions and members requiring attention show the
        latest live data and do not follow the filters.
      </p>

      {figuresNotice}

      {badges ? (
        <>
          {/* Row 1: money (Expected, Collected, Failed). Row 2: members (Active, Unpaid, Suspended). */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <KpiCard key={card.id} {...card} />
            ))}
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-4">
            <RevenueChart data={trend} />
            <SuccessRateChart data={trend} />
          </div>
        </>
      ) : (
        figuresError
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-start gap-4">
        {lists}
      </div>
    </div>
  );
}
