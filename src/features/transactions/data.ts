// DUMMY DATA — sample transactions for the prototype.
//
// They are built from the dashboard's dummy subscriptions and charges, so both pages tell the same
// story: every charge becomes the payment attempts that really happen on the retry schedule
// (charged from the 25th, retried on the 27th and 29th, then on the 1st, 4th and 7th).
// Replace `fetchTransactions()` in ./api.ts with the real API and this file can be deleted.

import { charges, subscriptions } from "@/features/dashboard/data";
import { addDays, REFERENCE_DATE } from "@/features/dashboard/filters";
import { formatDate, formatShortDate } from "@/features/dashboard/format";
import type { Charge, Subscription } from "@/features/dashboard/types";
import type { CardBrand, ReconciliationStatus, Transaction, TransactionEvent } from "./types";

/** The dummy data is a snapshot, so "today" is fixed (same day as the dashboard). */
export const DUMMY_TODAY = REFERENCE_DATE;

type Draft = Omit<Transaction, "id">;

const BRANDS: CardBrand[] = ["Visa", "Visa", "Mastercard", "JCB"];
const REASONS = ["insufficient funds", "card declined by the issuer", "do not honor", "card limit exceeded"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** [month offset from the due month, day of month]. Index 0 is the first charge, 1–5 are the retries. */
const SCHEDULE: [number, number][] = [
  [-1, 25],
  [-1, 27],
  [-1, 29],
  [0, 1],
  [0, 4],
  [0, 7],
];
const LAST_ATTEMPT = SCHEDULE.length - 1;

/** A charge that a member disputed with their bank (shown as "Disputed"). */
const DISPUTED_CHARGE = "CHG-0091";

// ----- Small helpers -----

/** Same text in, same number out — keeps the dummy data identical on every load. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function gatewayRef(key: string): string {
  return `GW-${hash(key).toString(16).toUpperCase().padStart(8, "0").slice(0, 6)}`;
}

/** Date (YYYY-MM-DD) of attempt `index` for a charge due on `due`. */
function attemptDate(due: string, index: number): string {
  const [offset, day] = SCHEDULE[index];
  const [year, month] = due.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + offset, day)).toISOString().slice(0, 10);
}

/** The first charge runs around 02:0x, retries run at 09:00. */
function timeOf(index: number, key: string): string {
  const h = hash(key);
  const seconds = String(h % 60).padStart(2, "0");
  return index === 0 ? `02:0${h % 8}:${seconds}` : `09:00:${seconds}`;
}

/** "2027-06-01" -> "June 2027" */
function periodOf(date: string): string {
  return `${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
}

/** Each member always pays with the same card. */
function cardOf(sub: Subscription): Pick<Transaction, "cardBrand" | "cardLast4"> {
  const h = hash(sub.id);
  return { cardBrand: BRANDS[h % BRANDS.length], cardLast4: String(1000 + ((h >>> 8) % 9000)) };
}

function failureNote(sub: Subscription): string {
  if (sub.status === "Suspended" && sub.suspendedAt) {
    return `All retries failed. The subscription was suspended on ${formatDate(sub.suspendedAt)}.`;
  }
  if (sub.status === "Grace Period" && sub.graceEndsAt) {
    return `The member is in a grace period until ${formatDate(sub.graceEndsAt)}.`;
  }
  return "";
}

// ----- One payment attempt of a charge -----

function buildAttempt(
  charge: Charge,
  sub: Subscription,
  index: number,
  status: "Paid" | "Failed",
  reason: string,
  isLatest: boolean,
): Draft {
  const date = attemptDate(charge.dueDate, index);
  const paidAt = `${date} ${timeOf(index, `${charge.id}-${index}`)}`;
  const reconciliation: ReconciliationStatus =
    status === "Failed" ? "Not applicable" : date <= addDays(DUMMY_TODAY, -2) ? "Matched" : "Pending";

  const events: TransactionEvent[] = [];
  let note = "";

  if (status === "Paid") {
    events.push({ title: "payment.succeeded received", at: paidAt, tone: "success" });
    if (reconciliation === "Matched") {
      const settled = addDays(date, 1);
      events.push({ title: `Settled in batch ${formatShortDate(settled)}`, at: `${settled} 15:00:00`, tone: "success" });
    } else {
      events.push({ title: "Awaiting settlement file (T+1)", at: null, tone: "warning" });
    }
  } else {
    events.push({ title: `payment.failed · ${reason}`, at: paidAt, tone: "danger" });
    if (index < LAST_ATTEMPT) {
      events.push({
        title: `Retry ${index + 1} of ${LAST_ATTEMPT} scheduled · due ${formatShortDate(charge.dueDate)}`,
        at: `${attemptDate(charge.dueDate, index + 1)} 09:00:00`,
        tone: "warning",
      });
    } else {
      events.push({ title: "All automatic retries used", at: paidAt, tone: "danger" });
    }
    if (isLatest) note = failureNote(sub);
  }

  return {
    subscriptionId: sub.id,
    memberName: sub.memberName,
    club: sub.club,
    amount: charge.amount,
    paidAt,
    ...cardOf(sub),
    status,
    gatewayRef: gatewayRef(`${charge.id}-${index}`),
    reconciliation,
    kind: index === 0 ? "AutoPay charge" : `Automatic retry ${index} of ${LAST_ATTEMPT}`,
    period: periodOf(charge.dueDate),
    events,
    note,
  };
}

/** All the attempts behind one monthly charge, oldest first. */
function attemptsFor(charge: Charge, sub: Subscription): Draft[] {
  const seed = hash(charge.id);
  const reason = REASONS[seed % REASONS.length];

  if (charge.status === "Paid") return [buildAttempt(charge, sub, 0, "Paid", reason, true)];

  if (charge.status === "Recovered") {
    // The first charge failed; retry 1 to 4 got the money.
    const recoveredAt = 1 + ((seed >>> 4) % 4);
    return Array.from({ length: recoveredAt + 1 }, (_, i) =>
      buildAttempt(charge, sub, i, i === recoveredAt ? "Paid" : "Failed", reason, i === recoveredAt),
    );
  }

  // Still unpaid: every attempt up to "today" failed.
  const done = SCHEDULE.map((_, i) => i).filter((i) => attemptDate(charge.dueDate, i) <= DUMMY_TODAY);
  return done.map((i) => buildAttempt(charge, sub, i, "Failed", reason, i === done[done.length - 1]));
}

function markDisputed(draft: Draft): Draft {
  return {
    ...draft,
    status: "Disputed",
    reconciliation: "Unmatched",
    events: [...draft.events, { title: "dispute.opened · reason: not recognized", at: "2027-05-22 11:20:00", tone: "danger" }],
    note: "Chargeback opened. Finance must respond with evidence by 12 Jun 2027.",
  };
}

// ----- A few hand-made rows so every status appears -----

/** A manual "Retry Payment" that is still waiting for the gateway. */
function manualRetry(sub: Subscription): Draft {
  const paidAt = `${DUMMY_TODAY} 10:12:31`;
  return {
    subscriptionId: sub.id,
    memberName: sub.memberName,
    club: sub.club,
    amount: sub.monthlyPrice,
    paidAt,
    ...cardOf(sub),
    status: "Processing",
    gatewayRef: gatewayRef(`manual-${sub.id}`),
    reconciliation: "Pending",
    kind: "Manual retry",
    period: periodOf(DUMMY_TODAY),
    events: [
      { title: "Charge sent · awaiting webhook", at: paidAt, tone: "info" },
      { title: "Status re-check scheduled", at: `${DUMMY_TODAY} 10:42:31`, tone: "info" },
    ],
    note: "No webhook yet. The processing lock is active, so no second charge can start.",
  };
}

function duplicateRefund(sub: Subscription): Draft {
  const paidAt = "2027-05-23 16:40:55";
  return {
    subscriptionId: sub.id,
    memberName: sub.memberName,
    club: sub.club,
    amount: sub.monthlyPrice,
    paidAt,
    ...cardOf(sub),
    status: "Refunded",
    gatewayRef: gatewayRef(`refund-${sub.id}`),
    reconciliation: "Matched",
    kind: "Refund",
    period: "Duplicate charge refunded",
    events: [{ title: "refund.succeeded", at: paidAt, tone: "success" }],
    note: "",
  };
}

// ----- Put it together -----

export function buildDummyTransactions(): Transaction[] {
  const subById = new Map(subscriptions.map((s) => [s.id, s]));
  const drafts: Draft[] = [];

  for (const charge of charges) {
    const sub = subById.get(charge.subscriptionId);
    if (!sub) continue;
    for (const draft of attemptsFor(charge, sub)) {
      drafts.push(charge.id === DISPUTED_CHARGE ? markDisputed(draft) : draft);
    }
  }

  const processing = subById.get("SUB-AP-000782");
  if (processing) drafts.push(manualRetry(processing));
  const refunded = subById.get("SUB-AP-000829");
  if (refunded) drafts.push(duplicateRefund(refunded));

  // Number them oldest first (like a real ledger), then show the newest on top.
  drafts.sort((a, b) => a.paidAt.localeCompare(b.paidAt) || a.gatewayRef.localeCompare(b.gatewayRef));
  return drafts
    .map((draft, i): Transaction => ({
      ...draft,
      id: `TX-${draft.paidAt.slice(2, 4)}${draft.paidAt.slice(5, 7)}-${String(i + 1).padStart(7, "0")}`,
    }))
    .reverse();
}

/** Built once, then reused. */
export const dummyTransactions: Transaction[] = buildDummyTransactions();
