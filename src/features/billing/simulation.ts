import { formatRupiah } from "@/features/dashboard/format";
import { clampRunDay, ordinal, type BillingRules } from "./rules";

/** Sample plan used by the preview (Blue Monthly). */
export const SAMPLE_PLAN = "Blue Monthly";
export const SAMPLE_PRICE = 499_000;
const CANCELLATION_FEE = 600_000;
const PROTECTION_MONTHS = 36;

export type MemberType = "new" | "existing" | "former";

export type SimulationInput = {
  memberType: MemberType;
  /** YYYY-MM-DD — registration (new / former) or AutoPay setup (existing). */
  registration: string;
  /** YYYY-MM-DD — end of the current paid membership (existing only). */
  currentEnds: string;
};

export type ScheduleRow = {
  key: string;
  date: string;
  label: string;
  amount: number;
  covers: string;
  tag: string;
  /** Rp0 card-check row. */
  muted: boolean;
};

export type Simulation = {
  registrationLabel: string;
  context: string;
  rows: ScheduleRow[];
  dueNow: number;
  protectedUntil: string;
  commitment: string;
  assumption: string;
};

export const DEFAULT_SIM_REGISTRATION = "2026-12-10";
export const DEFAULT_SIM_ENDS = "2027-01-15";

type Day = { y: number; m: number; d: number };

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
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

function parseDay(value: string, fallback: string): Day {
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
  const [y, m, d] = valid.split("-").map(Number);
  return { y, m: m - 1, d };
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
}

function monthOffset(y: number, m: number): { y: number; m: number } {
  return { y: y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
}

function addDays(day: Day, n: number): Day {
  const t = new Date(Date.UTC(day.y, day.m, day.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
}

function addMonths(day: Day, n: number): Day {
  const q = monthOffset(day.y, day.m + n);
  return { y: q.y, m: q.m, d: Math.min(day.d, daysInMonth(q.y, q.m)) };
}

function formatDay(day: Day): string {
  return `${day.d} ${MONTHS_SHORT[day.m]} ${day.y}`;
}

function dayKey(day: Day): number {
  return day.y * 10000 + day.m * 100 + day.d;
}

function roundAmount(value: number, rounding: BillingRules["rounding"]): number {
  if (rounding === "r100") return Math.round(value / 100) * 100;
  if (rounding === "r1000") return Math.round(value / 1000) * 1000;
  return Math.round(value);
}

/**
 * Preview of one member's payment schedule under the given billing rules.
 * Pure calculation — nothing is charged.
 */
export function simulateBilling(rules: BillingRules, input: SimulationInput): Simulation {
  const run = clampRunDay(rules.runDay);
  const price = SAMPLE_PRICE;
  const registered = parseDay(input.registration, DEFAULT_SIM_REGISTRATION);
  const currentEnds = parseDay(input.currentEnds, DEFAULT_SIM_ENDS);

  /** First period starting on `start`, charged on `firstAt`, then the next 3 monthly runs. */
  function plan(start: Day, firstAt: Day, firstLabel: string) {
    const monthDays = daysInMonth(start.y, start.m);
    const days = monthDays - start.d + 1;
    const full = !rules.prorationEnabled || start.d === 1;
    const rate = rules.dailyRateBasis === "dim" ? price / monthDays : price / 30;
    const amount = full ? price : Math.min(price, roundAmount(rate * days, rules.rounding));

    const rows: (ScheduleRow & { at: number })[] = [
      {
        key: "first",
        date: formatDay(firstAt),
        label: firstLabel,
        amount,
        at: dayKey(firstAt),
        covers: full
          ? `Covers all of ${MONTHS_LONG[start.m]} ${start.y}`
          : `Covers ${start.d} – ${monthDays} ${MONTHS_SHORT[start.m]} · ${days} of ${monthDays} days`,
        tag: full ? "Full month" : "Prorated",
        muted: false,
      },
    ];

    for (let k = 1; k <= 3; k += 1) {
      const target = monthOffset(start.y, start.m + k);
      const previous = monthOffset(start.y, start.m + k - 1);
      let when: Day = { y: previous.y, m: previous.m, d: run };
      let tag = "";
      if (dayKey(when) < dayKey(firstAt)) {
        when = firstAt;
        tag = "With first payment";
      }
      rows.push({
        key: `month-${k}`,
        date: formatDay(when),
        label: `Monthly payment · due 1 ${MONTHS_SHORT[target.m]}`,
        amount: price,
        at: dayKey(when),
        covers: `Covers all of ${MONTHS_LONG[target.m]} ${target.y}`,
        tag,
        muted: false,
      });
    }
    return { rows, days, monthDays, full };
  }

  let start = registered;
  let rows: (ScheduleRow & { at: number })[];
  let context = "";
  let assumption = "";
  let registrationLabel = "Registration date";

  if (input.memberType === "existing") {
    registrationLabel = "AutoPay setup date";
    start = addDays(currentEnds, 1);
    const firstAt = rules.existingFirstPeriod === "setup" ? registered : start;
    const p = plan(start, firstAt, "First AutoPay payment");
    const cardCheck: (ScheduleRow & { at: number })[] =
      rules.existingFirstPeriod === "start"
        ? [
            {
              key: "card-check",
              date: formatDay(registered),
              label: "AutoPay set up · card check",
              amount: 0,
              at: dayKey(registered),
              covers: "No membership days charged",
              tag: "",
              muted: true,
            },
          ]
        : [];
    rows = [...cardCheck, ...p.rows];
    context = `Current paid membership stays active until ${formatDay(currentEnds)}. AutoPay starts ${formatDay(start)}.`;
    assumption = `A2 · Existing members pay a prorated first period from the AutoPay start date, then join the ${ordinal(run)} billing run. Needs business approval.`;
  } else {
    const p = plan(
      registered,
      registered,
      input.memberType === "former" ? "Reactivation payment" : "First payment at sign-up",
    );
    rows = p.rows;
    assumption = `A1 · First period ${
      p.full ? "is a full month (starts on the 1st or proration off)" : `prorated: ${p.days} of ${p.monthDays} days`
    }. Full months are charged from the ${ordinal(run)} and due on the 1st. Needs business approval.`;
  }

  const dueNow = rows.filter((r) => r.at === dayKey(registered)).reduce((sum, r) => sum + r.amount, 0);
  const protectedUntil = formatDay(addDays(addMonths(start, PROTECTION_MONTHS), -1));

  const fourth = monthOffset(start.y, start.m + 3);
  const fourthPayment: Day = { y: fourth.y, m: fourth.m, d: run };
  const lastMonth = monthOffset(start.y, start.m + 4);
  const commitment = `Cancel button enabled after the 4th monthly payment (${formatDay(
    fourthPayment,
  )}; prorated first period not counted). Earliest last month: ${MONTHS_LONG[lastMonth.m]} ${
    lastMonth.y
  }. Cancellation fee ${formatRupiah(CANCELLATION_FEE)}.`;

  return {
    registrationLabel,
    context,
    rows: rows.map((row) => ({
      key: row.key,
      date: row.date,
      label: row.label,
      amount: row.amount,
      covers: row.covers,
      tag: row.tag,
      muted: row.muted,
    })),
    dueNow,
    protectedUntil,
    commitment,
    assumption,
  };
}
