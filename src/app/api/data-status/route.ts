import { connection } from "next/server";
import { listStatus } from "@/lib/cachedData";

/** Read-only: when each list was last loaded and whether it is reloading. Used by the Refresh button. */
export async function GET() {
  await connection();
  return Response.json(listStatus(), { headers: { "Cache-Control": "no-store" } });
}
