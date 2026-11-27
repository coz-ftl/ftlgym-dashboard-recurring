"use client";

import { useMemo, useState } from "react";
import { charges, subscriptions } from "../data";
import { defaultFilters } from "../filters";
import { buildTransactionExport } from "../export";
import { buildKpiCards } from "../kpiCards";
import { buildAttentionList, buildRecentTransactions } from "../lists";
import { summarize } from "../summary";
import { buildMonthlyTrend } from "../trends";
import type { DashboardFilters } from "../types";
import { AttentionList } from "./AttentionList";
import { ExportButton } from "./ExportButton";
import { FilterBar } from "./FilterBar";
import { KpiCard } from "./KpiCard";
import { RecentTransactions } from "./RecentTransactions";
import { RevenueChart } from "./RevenueChart";
import { SuccessRateChart } from "./SuccessRateChart";

/**
 * Data flow on this page:
 *   dummy arrays (../data)  ->  filters (state below)  ->  summarize() / buildMonthlyTrend()
 *                           ->  KPI cards + charts
 * Changing any filter re-runs the chain, so the cards and charts always match the selection.
 */
export function DashboardOverview() {
  const [filters, setFilters] = useState<DashboardFilters>(defaultFilters);

  const summary = useMemo(() => summarize(subscriptions, charges, filters), [filters]);
  const cards = useMemo(() => buildKpiCards(summary), [summary]);
  const trend = useMemo(() => buildMonthlyTrend(subscriptions, charges, filters), [filters]);
  const recentTransactions = useMemo(
    () => buildRecentTransactions(subscriptions, charges, filters),
    [filters],
  );
  const attention = useMemo(() => buildAttentionList(subscriptions, charges, filters), [filters]);

  const isDefault =
    filters.range === defaultFilters.range &&
    filters.region === defaultFilters.region &&
    filters.membershipType === defaultFilters.membershipType;

  return (
    <div className="flex flex-col gap-4">
      <FilterBar
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(defaultFilters)}
        isDefault={isDefault}
        actions={
          <ExportButton
            build={() => buildTransactionExport(subscriptions, charges, filters)}
            disabled={summary.chargeCount === 0}
          />
        }
      />

      <p className="m-0 text-xs leading-[18px] text-slate">
        Sample data as of 5 Jun 2027 · {summary.memberCount} of {subscriptions.length} members match the
        filters. Member and revenue cards show current status; payment and cancellation cards follow the
        date range. Charts show the last 6 months for the selected clubs and membership type, with the
        months inside the date range highlighted. Recent transactions follow all filters; members
        requiring attention follow the club and membership type. Export downloads the transactions that
        match the filters as a CSV file.
      </p>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
        {cards.map((card) => (
          <KpiCard key={card.id} {...card} />
        ))}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-4">
        <RevenueChart data={trend} />
        <SuccessRateChart data={trend} />
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-start gap-4">
        <RecentTransactions rows={recentTransactions} />
        <AttentionList {...attention} />
      </div>
    </div>
  );
}
