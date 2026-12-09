"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { buildKpiCards, clubOptions, type BadgesBreakdown } from "../badges";
import { loadBadgesAction } from "../badgesActions";
import { charges, subscriptions } from "../data";
import { buildTransactionExport } from "../export";
import { defaultFilters, liveDefaults, monthEnd, monthStart } from "../filters";
import { summarize } from "../summary";
import type { LiveFilters } from "../types";
import { ExportButton } from "./ExportButton";
import { FilterBar } from "./FilterBar";
import { KpiCard, KpiCardsSkeleton } from "./KpiCard";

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
 * Dashboard figures load one month at a time (wider windows timed out on MySQL).
 * Changing the month filter always refetches badges for that month.
 */
export function DashboardOverview({ badges, today, figuresNotice, figuresError, lists }: Props) {
  const defaults = useMemo(() => liveDefaults(today), [today]);
  const [filters, setFilters] = useState<LiveFilters>(defaults);
  const [liveBadges, setLiveBadges] = useState<BadgesBreakdown | null>(badges);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [loadingRange, startLoadRange] = useTransition();
  /** Month key ("YYYY-MM") already shown; skip duplicate fetches. */
  const loadedMonthRef = useRef<string | null>(
    badges ? defaults.range.from.slice(0, 7) : null,
  );

  useEffect(() => {
    if (badges) {
      setLiveBadges(badges);
      loadedMonthRef.current = defaults.range.from.slice(0, 7);
    }
  }, [badges, defaults.range.from]);

  const selectedMonth = filters.range.from.slice(0, 7);

  useEffect(() => {
    // Keep filters forced to a single month.
    const from = monthStart(selectedMonth);
    const to = monthEnd(selectedMonth);
    if (filters.range.from !== from || filters.range.to !== to) {
      setFilters((prev) => ({ ...prev, range: { from, to } }));
      return;
    }

    if (loadedMonthRef.current === selectedMonth) {
      setRangeError(null);
      return;
    }

    let cancelled = false;
    startLoadRange(async () => {
      const result = await loadBadgesAction(from, to);
      if (cancelled) return;
      if (!result.ok) {
        setRangeError(result.hint ? `${result.message} ${result.hint}` : result.message);
        return;
      }
      loadedMonthRef.current = selectedMonth;
      setRangeError(null);
      setLiveBadges(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedMonth, filters.range.from, filters.range.to]);

  const cards = useMemo(
    () => (liveBadges ? buildKpiCards(liveBadges.items, liveBadges.totals, filters) : []),
    [liveBadges, filters],
  );
  const clubs = useMemo(
    () => (liveBadges ? clubOptions(liveBadges.items) : [{ value: "all", label: "All clubs" }]),
    [liveBadges],
  );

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
        onReset={() => {
          loadedMonthRef.current = null;
          setFilters(defaults);
        }}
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

      {/* <p className="m-0 text-xs leading-[18px] text-slate">
        Figures load for <strong>one month</strong> at a time (wider ranges timed out on the database). Changing the
        month refetches from the API. Club filter applies to the loaded month. Recent transactions and members
        requiring attention do not follow these filters.
      </p> */}

      {figuresNotice}
      {rangeError && (
        <div
          role="alert"
          className="rounded-[10px] border border-danger/30 bg-danger-bg px-4 py-3 text-[13px] leading-5 text-danger"
        >
          {rangeError}
        </div>
      )}

      {loadingRange ? (
        <KpiCardsSkeleton label={`Loading figures for ${selectedMonth}`} />
      ) : liveBadges ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <KpiCard key={card.id} {...card} />
          ))}
        </div>
      ) : (
        figuresError
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-start gap-4">
        {lists}
      </div>
    </div>
  );
}
