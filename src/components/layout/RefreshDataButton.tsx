"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { refreshData } from "@/lib/refreshData";
import { DATA_REFRESH_EVENT } from "./TopProgressBar";

type ListStatus = { fetchedAt: number | null; refreshing: boolean; failed: boolean };
type Status = Record<"subscriptions" | "transactions" | "recovery" | "badges" | "reports", ListStatus>;

const KEYS = ["subscriptions", "transactions", "recovery", "badges", "reports"] as const;
const POLL_MS = 3000;
const GIVE_UP_MS = 60 * 60_000;

async function readStatus(): Promise<Status> {
  const res = await fetch("/api/data-status", { cache: "no-store" });
  return res.json();
}

/**
 * Starts a background reload and returns at once, so the page stays usable.
 * It polls the status until the reload finishes, then refreshes the page to show the new data.
 */
export function RefreshDataButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const polling = useRef(false);

  useEffect(() => () => clearInterval(timer.current), []);

  async function onClick() {
    if (busy) return;
    setBusy(true);
    const before = await readStatus();
    await refreshData();
    window.dispatchEvent(new Event(DATA_REFRESH_EVENT));

    const started = Date.now();
    let sawRefreshing = false;

    timer.current = setInterval(async () => {
      if (polling.current) return;
      polling.current = true;
      try {
        const now = await readStatus();
        sawRefreshing ||= KEYS.some((k) => now[k].refreshing);
        const changed = KEYS.some((k) => now[k].fetchedAt !== before[k].fetchedAt);
        const idle = KEYS.every((k) => !now[k].refreshing);
        const done = idle && (changed || sawRefreshing);
        if (done || Date.now() - started > GIVE_UP_MS) {
          clearInterval(timer.current);
          setBusy(false);
          router.refresh();
        }
      } catch {
        // A failed poll is retried on the next tick.
      } finally {
        polling.current = false;
      }
    }, POLL_MS);
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-live="polite"
      className="h-9 rounded-lg border border-field-border bg-white px-3 text-[13px] font-semibold text-heading hover:bg-field-bg disabled:cursor-default disabled:opacity-60 disabled:hover:bg-white"
    >
      {busy ? "Updating in background…" : "Refresh data"}
    </button>
  );
}
