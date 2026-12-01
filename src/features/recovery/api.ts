import { dummyRecoveryCases } from "./data";
import type { RecoveryCase } from "./types";

/**
 * Every recovery case.
 *
 * DUMMY for now. When the API is ready, call it here, map the response to `RecoveryCase`
 * and return the list. The page, stage tabs and actions keep working.
 */
export async function fetchRecoveryCases(): Promise<RecoveryCase[]> {
  return dummyRecoveryCases;
}
