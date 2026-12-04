import { formatRupiah, formatShortDate } from "./format";
import { deadlineLabel } from "@/features/recovery/filters";
import { stageLabel, stageTone } from "@/features/recovery/status";
import type { RecoveryCase } from "@/features/recovery/types";
import { paymentTone } from "@/features/transactions/display";
import type { PillTone } from "@/components/ui/StatusPill";
import type { Transaction } from "@/features/transactions/types";

// The two dashboard lists, built from the live Transactions and Payment Recovery data.

// ----- Recent transactions -----

export type RecentTransactionRow = {
  id: string;
  memberName: string;
  club: string;
  /** "2026-11-24 18:25:46"; empty when the API sent no date. */
  paidAt: string;
  amount: number;
  status: string;
  tone: PillTone;
};

/** The newest payments first (by payment date). */
export function buildRecentTransactions(rows: Transaction[], limit = 6): RecentTransactionRow[] {
  return [...rows]
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt) || b.id.localeCompare(a.id))
    .slice(0, limit)
    .map((t) => ({
      id: t.id,
      memberName: t.memberName,
      club: t.club,
      paidAt: t.paidAt,
      amount: t.amount,
      status: t.status,
      tone: paymentTone(t.status),
    }));
}

// ----- Members requiring attention -----

export type AttentionRow = {
  /** One member can have several cases, so this is the case id. */
  id: string;
  subscriptionId: string;
  memberName: string;
  /** What is wrong, e.g. "Rp499.000 unpaid since 1 Jun". */
  issue: string;
  /** The deadline text, e.g. "8 Dec · 7 days". May be empty. */
  when: string;
  status: string;
  tone: PillTone;
};

export type AttentionList = {
  rows: AttentionRow[];
  /** All open cases (the card only lists the first few). */
  total: number;
};

const STAGE_ORDER: Record<RecoveryCase["stage"], number> = { grace: 0, suspended: 1 };

/**
 * Open recovery cases (everything except "recovered").
 * Grace-period cases come first, nearest deadline on top; then suspended, newest failure first.
 */
export function buildAttentionList(cases: RecoveryCase[], today: string, limit = 5): AttentionList {
  const open = cases;

  const sorted = [...open].sort((a, b) => {
    if (a.stage !== b.stage) return STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage];
    if (a.stage === "grace") return (a.graceEndsAt ?? "9999").localeCompare(b.graceEndsAt ?? "9999");
    return b.failedAt.localeCompare(a.failedAt);
  });

  const rows = sorted.slice(0, limit).map((c): AttentionRow => {
    const amount = c.amountDueLabel || formatRupiah(c.amountDue);
    const since = c.failedAtLabel || (c.failedAt ? formatShortDate(c.failedAt) : "");
    const when = deadlineLabel(c, today).text;
    return {
      id: c.id,
      subscriptionId: c.subscriptionId,
      memberName: c.memberName,
      issue: since ? `${amount} unpaid since ${since}` : `${amount} unpaid`,
      when: when === "—" ? "" : when,
      status: stageLabel(c.stage, c.statusLabel),
      tone: stageTone(c.stage, c.statusLabel),
    };
  });

  return { rows, total: open.length };
}
