import { connection } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { searchMembers } from "@/features/subscriptions/filters";
import { getSubscriptions } from "@/lib/cachedData";

/**
 * Read-only: finds members for the top-bar search. `?q=` is matched against name, subscription ID,
 * member ID and phone, using the subscriptions already kept on the server (no extra API call).
 */
export async function GET(request: Request) {
  await connection();
  const query = new URL(request.url).searchParams.get("q") ?? "";
  const headers = { "Cache-Control": "no-store" };

  try {
    const { data } = await getSubscriptions();
    const results = searchMembers(data, query).map((row) => ({
      id: row.id,
      memberName: row.memberName,
      clubName: row.clubName,
      packageTitle: row.packageTitle,
      status: row.status,
    }));
    return Response.json({ results }, { headers });
  } catch (error) {
    unstable_rethrow(error);
    return Response.json({ results: [], error: "Couldn’t load members. Try again." }, { status: 502, headers });
  }
}
