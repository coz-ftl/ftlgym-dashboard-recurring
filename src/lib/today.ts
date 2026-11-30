/**
 * Today's date in Jakarta time, as YYYY-MM-DD.
 * Next.js only lets a server component read the clock after it has waited for uncached data
 * (such as an API call), so call this after the `await`.
 */
export function todayInJakarta(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}
