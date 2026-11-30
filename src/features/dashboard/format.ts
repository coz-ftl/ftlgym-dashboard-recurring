// Indonesian number format: Rp1.089.416.000 and 95,1%
const LOCALE = "id-ID";

export function formatNumber(n: number): string {
  return n.toLocaleString(LOCALE);
}

export function formatRupiah(n: number): string {
  return `Rp${n.toLocaleString(LOCALE)}`;
}

export function formatPercent(n: number): string {
  return `${n.toLocaleString(LOCALE, { maximumFractionDigits: 1 })}%`;
}

/** Rupiah shown as millions, e.g. 13_400_000 -> "13,4". */
export function formatMillions(rupiah: number): string {
  return (rupiah / 1_000_000).toLocaleString(LOCALE, { maximumFractionDigits: 1 });
}

/** "2027-06-07" -> "7 Jun" (done by hand so server and browser always print the same text). */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatShortDate(iso: string): string {
  const [, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]}`;
}

/** "2027-06-25" -> "25 Jun 2027" */
export function formatDate(iso: string): string {
  return `${formatShortDate(iso)} ${iso.slice(0, 4)}`;
}

/** "2026-11-25 18:25:22" -> "25 Nov 2026, 18:25" */
export function formatDateTime(value: string): string {
  const time = value.slice(11, 16);
  return time ? `${formatDate(value.slice(0, 10))}, ${time}` : formatDate(value.slice(0, 10));
}

/** "2027-06-01" -> "Jun" */
export function formatMonth(iso: string): string {
  return MONTHS[Number(iso.slice(5, 7)) - 1];
}
