import { connection } from "next/server";

/**
 * Today's date in Jakarta time, as YYYY-MM-DD.
 * The page data is cached, so Next.js would otherwise freeze the clock at build time.
 * Waiting for the real request first makes sure the date is read per request.
 */
export async function todayInJakarta(): Promise<string> {
  await connection();
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}
