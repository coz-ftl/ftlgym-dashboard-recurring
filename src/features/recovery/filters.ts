import { formatShortDate } from "@/features/dashboard/format";
import type { RecoveryCase, StageFilter, StageTab } from "./types";

/** "All open" hides recovered cases; every other tab shows only that stage. */
export function filterByStage(rows: RecoveryCase[], stage: StageFilter): RecoveryCase[] {
  if (stage === "all") return rows.filter((r) => r.stage !== "recovered");
  return rows.filter((r) => r.stage === stage);
}

/** Stage tabs with counts taken from the data. */
export function buildStageTabs(rows: RecoveryCase[], today: string): StageTab[] {
  const count = (stage: StageFilter) => filterByStage(rows, stage).length;
  const graceEnds = rows.find((r) => r.stage === "grace" && r.graceEndsAt)?.graceEndsAt;

  return [
    { id: "all", label: "All open", count: count("all"), toneClass: "text-ink" },
    {
      id: "grace",
      label: graceEnds ? `Grace period · ends ${formatShortDate(graceEnds)}` : "Grace period",
      count: count("grace"),
      toneClass: "text-warning",
    },
    { id: "suspended", label: "Suspended", count: count("suspended"), toneClass: "text-danger" },
    { id: "disputed", label: "Disputed", count: count("disputed"), toneClass: "text-danger" },
    {
      id: "recovered",
      label: "Recovered (30 days)",
      count: count("recovered"),
      toneClass: "text-success",
    },
  ];
}

/**
 * Deadline shown in the table:
 * - grace: "7 Jun · 2 days"
 * - suspended (grace ended): "Ended 7 May"
 * - disputed: the case note
 * - recovered: "—"
 */
export function deadlineLabel(row: RecoveryCase, today: string): { text: string; urgent: boolean } {
  if (row.stage === "disputed") {
    return { text: row.deadlineNote || "—", urgent: false };
  }
  if (row.stage === "recovered") {
    return { text: "—", urgent: false };
  }
  if (!row.graceEndsAt) {
    return { text: "—", urgent: false };
  }

  if (row.stage === "suspended" || row.graceEndsAt < today) {
    return { text: `Ended ${formatShortDate(row.graceEndsAt)}`, urgent: false };
  }

  // Calendar days from today to the deadline (5 Jun → 7 Jun = 2 days), matching the prototype.
  const from = new Date(`${today}T00:00:00Z`);
  const to = new Date(`${row.graceEndsAt}T00:00:00Z`);
  const daysLeft = Math.round((to.getTime() - from.getTime()) / 86_400_000);
  const dayWord = daysLeft === 1 ? "day" : "days";
  return {
    text:
      daysLeft <= 0
        ? `${formatShortDate(row.graceEndsAt)} · ends today`
        : `${formatShortDate(row.graceEndsAt)} · ${daysLeft} ${dayWord}`,
    urgent: true,
  };
}

export function retriesLabel(row: RecoveryCase): string {
  if (row.stage === "disputed" && row.retriesUsed === 0) return "—";
  return `${row.retriesUsed} of ${row.retriesTotal}`;
}
