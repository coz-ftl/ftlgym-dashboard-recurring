"use server";

import { refreshAllLists } from "./cachedData";

/**
 * Start reloading the subscription, transaction and recovery lists in the background.
 * Returns at once; the old data stays on screen until the new copy is ready.
 */
export async function refreshData(): Promise<void> {
  refreshAllLists();
}
