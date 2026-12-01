import { fetchRecoveryCases } from "../api";
import { DUMMY_TODAY } from "../data";
import { RecoveryView } from "./RecoveryView";

/**
 * Server component: loads the recovery cases, then hands them to the interactive table.
 * Wrap it in <Suspense> (see the page).
 *
 * When the API is connected: catch errors here and show an error card, and pass today's date
 * in Jakarta time instead of DUMMY_TODAY.
 */
export async function RecoveryData() {
  const rows = await fetchRecoveryCases();
  return <RecoveryView rows={rows} today={DUMMY_TODAY} />;
}
