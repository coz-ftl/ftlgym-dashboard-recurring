import "server-only";

// Server-only: the token never reaches the browser, and there is no CORS problem
// because the request is made by the Next.js server, not by the page.
//
// Settings live in .env.local:
//   RECURRING_API_BASE_URL=http://127.0.0.1:8000
//   RECURRING_API_TOKEN=<your token>        (sent as "Authorization: Bearer <token>")

const DEFAULT_BASE_URL = "http://127.0.0.1:8000";

/** An error whose message is safe and clear enough to show on the page. */
export class RecurringApiError extends Error {
  constructor(
    message: string,
    /** A short tip on how to fix it, shown under the message. */
    readonly hint?: string,
  ) {
    super(message);
    this.name = "RecurringApiError";
  }
}

/**
 * GET one path from the recurring-payments API and return the parsed body. Pass `options.body`
 * to POST that JSON instead.
 * Returns null when the API answers 404 (the record does not exist).
 * Every other problem (backend down, bad token, error status, broken JSON) throws a RecurringApiError.
 */
export async function callApi<T extends { status: boolean; message: string }>(
  path: string,
  options?: { body: unknown },
): Promise<T | null> {
  const baseUrl = (process.env.RECURRING_API_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, "");
  const token = process.env.RECURRING_API_TOKEN;

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: options ? "POST" : "GET",
      cache: "no-store", // always show current data
      headers: {
        Accept: "application/json",
        ...(options ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new RecurringApiError(
      `Could not reach the API at ${baseUrl}.`,
      "Check that the backend is running, or change RECURRING_API_BASE_URL in .env.local.",
    );
  }

  if (response.status === 404) return null;

  if (response.status === 401 || response.status === 403) {
    throw new RecurringApiError(
      `The API refused the request (HTTP ${response.status}).`,
      token
        ? "The token may be wrong or expired. Update RECURRING_API_TOKEN in .env.local."
        : "Set RECURRING_API_TOKEN in .env.local, then restart the dev server.",
    );
  }
  if (!response.ok) {
    let message = `The API answered with an error (HTTP ${response.status}).`;
    try {
      const text = (await response.text()).trim();
      if (text) {
        try {
          const json = JSON.parse(text) as { message?: unknown };
          if (typeof json.message === "string" && json.message.trim()) {
            message = json.message.trim();
          } else {
            message = text.slice(0, 240);
          }
        } catch {
          message = text.slice(0, 240);
        }
      }
    } catch {
      // ignore body read errors; the status alone is still useful
    }
    throw new RecurringApiError(message);
  }

  let body: T;
  try {
    body = (await response.json()) as T;
  } catch {
    throw new RecurringApiError("The API response was not valid JSON.");
  }
  if (!body.status) {
    throw new RecurringApiError(body.message || "The API reported a failure.");
  }
  return body;
}
