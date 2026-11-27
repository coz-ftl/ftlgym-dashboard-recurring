import { formatNumber, formatPercent, formatRupiah, formatShortDate } from "./format";
import type { DashboardSummary } from "./summary";
import type { KpiCardData } from "./types";

const percent = (part: number, whole: number) => (whole === 0 ? null : (part / whole) * 100);

/** Turns the summary numbers into the 8 cards shown on the dashboard (label, value, small note). */
export function buildKpiCards(s: DashboardSummary): KpiCardData[] {
  const successful = s.paidFirstTry + s.recovered;
  const firstTryRate = percent(s.paidFirstTry, s.chargeCount);
  const failedRate = percent(s.failed, s.chargeCount);
  const recoveryRate = percent(s.recovered, s.recovered + s.failed);
  const cancelRate = percent(s.cancellations, s.activeMembers);

  return [
    {
      id: "active-members",
      label: "Active AutoPay members",
      value: formatNumber(s.activeMembers),
      note: s.newMembers > 0 ? `+${formatNumber(s.newMembers)} new this period` : "No new members this period",
      tone: s.newMembers > 0 ? "success" : "neutral",
    },
    {
      id: "monthly-revenue",
      label: "Monthly recurring revenue",
      value: formatRupiah(s.monthlyRevenue),
      note:
        s.activeMembers > 0
          ? `Avg ${formatRupiah(Math.round(s.monthlyRevenue / s.activeMembers))} per member`
          : "No active members",
      tone: "neutral",
    },
    {
      id: "successful-payments",
      label: "Successful payments",
      value: formatNumber(successful),
      note:
        firstTryRate === null
          ? "No charges in this period"
          : `${formatPercent(firstTryRate)} first-attempt success`,
      tone: "success",
    },
    {
      id: "failed-payments",
      label: "Failed payments",
      value: formatNumber(s.failed),
      note: failedRate === null ? "No charges in this period" : `${formatPercent(failedRate)} of attempts`,
      tone: s.failed > 0 ? "danger" : "neutral",
    },
    {
      id: "grace-members",
      label: "Grace period members",
      value: formatNumber(s.graceMembers),
      note: s.earliestGraceDeadline
        ? `Earliest deadline ${formatShortDate(s.earliestGraceDeadline)}`
        : "None in grace period",
      tone: s.graceMembers > 0 ? "warning" : "neutral",
    },
    {
      id: "suspended-members",
      label: "Suspended members",
      value: formatNumber(s.suspendedMembers),
      note:
        s.suspendedInRange > 0
          ? `${formatNumber(s.suspendedInRange)} suspended this period`
          : "None suspended this period",
      tone: "neutral",
    },
    {
      id: "cancellations",
      label: "AutoPay cancellations",
      value: formatNumber(s.cancellations),
      note:
        cancelRate === null ? "No active members" : `${formatPercent(cancelRate)} of active members`,
      tone: "neutral",
    },
    {
      id: "recovery-rate",
      label: "Payment recovery rate",
      value: recoveryRate === null ? "—" : formatPercent(recoveryRate),
      note:
        recoveryRate === null
          ? "No failed first attempts"
          : `${formatNumber(s.recovered)} of ${formatNumber(s.recovered + s.failed)} recovered`,
      tone: recoveryRate === null ? "neutral" : "success",
    },
  ];
}
