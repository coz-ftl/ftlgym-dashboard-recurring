import "server-only";
import { RecurringApiError } from "./recurringApi";

/** A loaded list is fresh for this long. Older lists are still shown while they reload in the background. */
export const FRESH_MS = 60 * 60_000;

export type Loaded<T> = {
  data: T;
  /** When this copy was fetched from the API (epoch ms). */
  fetchedAt: number;
  /** Set when the newest refresh failed, so `data` is the previous good copy. */
  refreshError?: string;
};

type Entry = { data: unknown; fetchedAt: number };

type Slot = {
  /** The last successfully loaded copy. Kept even when a later refresh fails. */
  entry?: Entry;
  /** Shared promise while a load is running, so concurrent callers do not start extra API calls. */
  inFlight?: Promise<void>;
  /** The error from the newest failed load, cleared when a load succeeds. */
  lastError?: unknown;
  /** Counts `patchList` calls, so a load that began before a patch can tell it is out of date. */
  patches?: number;
};

type Store = Map<string, Slot>;

// Stored on globalThis so every bundle of the server code shares one store.
const globalForStore = globalThis as typeof globalThis & { __ftlDataStore?: Store };
const store: Store = (globalForStore.__ftlDataStore ??= new Map());

function slotFor(key: string): Slot {
  let slot = store.get(key);
  if (!slot) {
    slot = {};
    store.set(key, slot);
  }
  return slot;
}

function errorMessage(error: unknown): string {
  return error instanceof RecurringApiError ? error.message : "Something went wrong while loading.";
}

/**
 * Load one list in the background. Never rejects; a failure is recorded in the slot and the
 * previous good copy is left untouched.
 */
export function startRefresh<T>(key: string, load: () => Promise<T>): Promise<void> {
  const slot = slotFor(key);
  if (slot.inFlight) return slot.inFlight;

  const patchesAtStart = slot.patches ?? 0;
  slot.inFlight = load()
    .then((data) => {
      // A patch landed while this load was running, so this copy may predate the change it
      // describes. Drop it; the reload that `reloadAfterWrite` queues replaces it.
      if ((slot.patches ?? 0) !== patchesAtStart) return;
      slot.entry = { data, fetchedAt: Date.now() };
      slot.lastError = undefined;
    })
    .catch((error: unknown) => {
      slot.lastError = error;
    })
    .finally(() => {
      slot.inFlight = undefined;
    });
  return slot.inFlight;
}

/**
 * Change the loaded copy of a list in place (for example after a write the API has accepted),
 * so pages show the result at once. `fetchedAt` is left alone, because the data was not
 * re-fetched. Does nothing when the list has not been loaded yet.
 */
export function patchList<T>(key: string, update: (data: T) => T): void {
  const slot = store.get(key);
  if (!slot?.entry) return;
  slot.entry.data = update(slot.entry.data as T);
  slot.patches = (slot.patches ?? 0) + 1;
}

/**
 * Reload a list in the background after a write. A reload already running may have started
 * before the write and carry old data, so this waits for it and then starts a fresh one.
 */
export function reloadAfterWrite<T>(key: string, load: () => Promise<T>): void {
  const running = store.get(key)?.inFlight;
  void (running ?? Promise.resolve()).then(() => startRefresh(key, load));
}

function toLoaded<T>(entry: Entry, lastError: unknown): Loaded<T> {
  return {
    data: entry.data as T,
    fetchedAt: entry.fetchedAt,
    refreshError: lastError === undefined ? undefined : errorMessage(lastError),
  };
}

/**
 * Read one list.
 * - Nothing loaded yet: wait for the first load (throws if it fails).
 * - Loaded and fresh: return it at once.
 * - Loaded but older than FRESH_MS: return it at once and reload in the background.
 * A failed reload never replaces the last good copy.
 */
export async function readList<T>(key: string, load: () => Promise<T>): Promise<Loaded<T>> {
  const slot = slotFor(key);

  if (!slot.entry) {
    await startRefresh(key, load);
    if (slot.entry) return toLoaded<T>(slot.entry, slot.lastError);
    const error = slot.lastError;
    throw error instanceof RecurringApiError ? error : new RecurringApiError(errorMessage(error));
  }

  if (Date.now() - slot.entry.fetchedAt >= FRESH_MS) void startRefresh(key, load);
  return toLoaded<T>(slot.entry, slot.lastError);
}

/** Read-only status of one list, for the Refresh button. */
export function statusOf(key: string): { fetchedAt: number | null; refreshing: boolean; failed: boolean } {
  const slot = store.get(key);
  return {
    fetchedAt: slot?.entry?.fetchedAt ?? null,
    refreshing: Boolean(slot?.inFlight),
    failed: slot?.lastError !== undefined,
  };
}
