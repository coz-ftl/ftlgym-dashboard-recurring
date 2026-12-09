"use client";

import { useEffect, useState } from "react";
import { useLinkStatus } from "next/link";

/** Dispatched on `window` when the user starts a data refresh, so the bar starts straight away. */
export const DATA_REFRESH_EVENT = "ftl-data-refresh-started";
/** Dispatched on `window` with detail = true/false while a sidebar link navigation is pending. */
export const NAV_PENDING_EVENT = "ftl-nav-pending";
/** Set before navigating from login so the dashboard progress bar picks up the in-flight refresh. */
export const PENDING_DATA_REFRESH_KEY = "ftl-pending-data-refresh";

const POLL_MS = 500;
/** Keep checking this long after the last sign of data loading, in case a load starts a moment later. */
const IDLE_STOP_MS = 6000;
/** How long the bar stays full after the last list finishes. */
const DONE_HOLD_MS = 500;
/** The bar never looks empty once loading has started. */
const MIN_PROGRESS = 0.08;
/** A navigation shorter than this does not show the bar, so quick clicks do not flash it. */
const NAV_SHOW_DELAY_MS = 150;

type Status = Record<string, { refreshing: boolean }>;

/**
 * Put inside a sidebar <Link>. Reports whether that navigation is still pending to the top bar.
 * Uses Next.js's `useLinkStatus` (see the docs for the hook).
 */
export function NavPendingReporter() {
  const { pending } = useLinkStatus();

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(NAV_PENDING_EVENT, { detail: pending }));
    if (!pending) return;
    // If the link unmounts while still pending, clear the bar.
    return () => {
      window.dispatchEvent(new CustomEvent(NAV_PENDING_EVENT, { detail: false }));
    };
  }, [pending]);

  return null;
}

/**
 * Thin bar at the top of the page.
 *  - Loading API data: the bar fills as each list finishes (4 lists, so each one adds 25%).
 *    It only asks /api/data-status how things are going, so the page itself is never blocked.
 *  - Sidebar navigation: a moving bar, since there is nothing to measure.
 */
export function TopProgressBar() {
  const [dataLoading, setDataLoading] = useState(false);
  /** 0 to 1: lists finished in this round divided by lists loading in this round. */
  const [progress, setProgress] = useState(0);
  const [navLoading, setNavLoading] = useState(false);
  const [restart, setRestart] = useState(0);

  // Poll the data status. `restart` begins a new round after a refresh click.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let lastBusy = Date.now();
    /** Lists that took part in the current round, and the ones among them that are done. */
    const round = new Set<string>();
    const finished = new Set<string>();

    function endRound() {
      hideTimer = undefined;
      round.clear();
      finished.clear();
      setDataLoading(false);
      setProgress(0);
    }

    async function check() {
      let status: Status | null = null;
      try {
        const res = await fetch("/api/data-status", { cache: "no-store" });
        status = (await res.json()) as Status;
      } catch {
        // Ignore a failed check; the next one runs on the next tick.
      }
      if (stopped) return;

      let busy = false;
      if (status) {
        const busyKeys = Object.entries(status)
          .filter(([, list]) => list.refreshing)
          .map(([key]) => key);
        busy = busyKeys.length > 0;

        if (busy) {
          clearTimeout(hideTimer);
          hideTimer = undefined;
          lastBusy = Date.now();
          for (const key of busyKeys) {
            round.add(key);
            finished.delete(key);
          }
          for (const key of round) if (!busyKeys.includes(key)) finished.add(key);
          setDataLoading(true);
          // Never moves backwards, even if another list joins the round late.
          setProgress((prev) => Math.max(prev, finished.size / round.size));
        } else if (round.size > 0) {
          // Every list in this round is done: fill the bar, then hide it.
          setProgress(1);
          hideTimer ??= setTimeout(endRound, DONE_HOLD_MS);
        } else {
          setDataLoading(false);
        }
      }

      const keepPolling = busy || round.size > 0 || Date.now() - lastBusy < IDLE_STOP_MS;
      if (keepPolling) timer = setTimeout(check, POLL_MS);
    }

    void check();
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearTimeout(hideTimer);
    };
  }, [restart]);

  useEffect(() => {
    const onRefresh = () => setRestart((n) => n + 1);
    window.addEventListener(DATA_REFRESH_EVENT, onRefresh);

    // Login starts refresh before this bar mounts; pick it up via sessionStorage.
    try {
      if (sessionStorage.getItem(PENDING_DATA_REFRESH_KEY) === "1") {
        sessionStorage.removeItem(PENDING_DATA_REFRESH_KEY);
        setRestart((n) => n + 1);
      }
    } catch {
      // sessionStorage may be unavailable
    }

    return () => window.removeEventListener(DATA_REFRESH_EVENT, onRefresh);
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onNav = (event: Event) => {
      const pending = (event as CustomEvent<boolean>).detail;
      clearTimeout(timer);
      if (pending) timer = setTimeout(() => setNavLoading(true), NAV_SHOW_DELAY_MS);
      else setNavLoading(false);
    };
    window.addEventListener(NAV_PENDING_EVENT, onNav);
    return () => {
      window.removeEventListener(NAV_PENDING_EVENT, onNav);
      clearTimeout(timer);
    };
  }, []);

  if (!dataLoading && !navLoading) return null;

  const percent = Math.round(Math.max(progress, MIN_PROGRESS) * 100);

  return (
    <div
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={dataLoading ? percent : undefined}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] overflow-hidden bg-[#3b4252]"
    >
      {dataLoading ? (
        <div
          className="h-full bg-green-500 transition-[width] duration-500 ease-out"
          style={{ width: `${percent}%` }}
        />
      ) : (
        <div
          className="h-full w-1/3 bg-green-500"
          style={{ animation: "ftl-loading-sweep 1.2s ease-in-out infinite" }}
        />
      )}
    </div>
  );
}
