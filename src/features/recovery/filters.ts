import { formatShortDate } from "@/features/dashboard/format";
import type { RecoveryCase, StageFilter, StageTab } from "./types";

/** "All open" hides recovered cases; every other tab shows only that stage. */
export function filterByStage(rows: RecoveryCase[], stage: StageFilter): RecoveryCase[] {
  if (stage === "all") return rows;
  return rows.filter((r) => r.stage === stage);
}

/** Stage tabs with counts taken from the data. */
export function buildStageTabs(rows: RecoveryCase[]): StageTab[] {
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
  ];
}

/**
 * Deadline shown in the table. Prefer the API label when the backend already
 * computed overdue / days-left wording.
 */
export function deadlineLabel(row: RecoveryCase, today: string): { text: string; urgent: boolean } {
  if (row.graceDeadlineLabel) {
    const overdue = /overdue/i.test(row.graceDeadlineLabel) || (row.graceEndsAt != null && row.graceEndsAt < today);
    return {
      text: row.graceDeadlineLabel,
      urgent: row.stage === "grace" && !overdue,
    };
  }

  if (!row.graceEndsAt) {
    return { text: "—", urgent: false };
  }

  if (row.stage === "suspended" || row.graceEndsAt < today) {
    return { text: `Ended ${formatShortDate(row.graceEndsAt)}`, urgent: false };
  }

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
  if (row.retriesLabel) return row.retriesLabel;
  return `${row.retriesUsed} of ${row.retriesTotal}`;
}
