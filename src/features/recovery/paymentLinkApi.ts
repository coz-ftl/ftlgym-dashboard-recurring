import "server-only";
import https from "node:https";
import { notePaymentConfirmed, noteRetryRecorded } from "@/lib/cachedData";
import { callApi, RecurringApiError } from "@/lib/recurringApi";
import {
  type CheckPaymentInput,
  type CheckPaymentResult,
  type PaymentLinkInput,
  type PaymentLinkResult,
  type PaymentLinkStep,
  type ReminderInput,
  type ReminderResult,
  TEST_EMAIL,
} from "./paymentLink";

// Server-only: the GymMaster key, the member token and the email key never reach the browser.
//
// Settings in .env.local:
//   GM_API_KEY=<GymMaster API key>            (sent as "X-GM-API-KEY")
//   INTERNAL_SECRET_KEY=<email service key>   (sent as "X-Api-Key")
// Optional (defaults below):
//   GM_BASE_URL=https://ftl.gymmasteronline.com/portal/api/v1
//   EMAIL_API_BASE_URL=http://127.0.0.1:8001

const DEFAULT_GM_BASE_URL = "https://ftl.gymmasteronline.com/portal/api/v1";
const DEFAULT_EMAIL_BASE_URL = "http://127.0.0.1:8001";
const TIMEOUT_MS = 30_000;

/** What every GymMaster answer has in common. `error` is null when all went well. */
type GmBody = { error?: unknown };

type GmLoginBody = GmBody & { result?: { token?: string } | null };
type GmBalanceBody = GmBody & {
  result?: { postingid?: number | null }[] | null;
  owingamount?: string | null;
};
type GmPaymentBody = GmBody & { payment_url?: string | null; transaction_ref?: string | null };

function describeGmError(error: unknown): string {
  if (typeof error === "string") return error.slice(0, 240);
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message.slice(0, 240);
  }
  return error ? JSON.stringify(error).slice(0, 240) : "";
}

/** One call to the GymMaster portal API. Throws a RecurringApiError with a readable message on any problem. */
async function gmRequest<T extends GmBody>(
  path: string,
  options: { method: "GET" | "POST"; token?: string; body?: unknown; baseUrl?: string },
): Promise<T> {
  const apiKey = process.env.GM_API_KEY;
  if (!apiKey) {
    throw new RecurringApiError("GM_API_KEY is not set.", "Add GM_API_KEY to .env.local, then restart the dev server.");
  }
  const baseUrl = (options.baseUrl ?? process.env.GM_BASE_URL ?? DEFAULT_GM_BASE_URL).replace(/\/$/, "");

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: options.method,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        "X-GM-API-KEY": apiKey,
        ...(options.token ? { "X-GM-AUTH": options.token } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new RecurringApiError("Could not reach GymMaster.", "Check the network connection, then try again.");
  }

  let body: T;
  try {
    body = (await response.json()) as T;
  } catch {
    throw new RecurringApiError(`GymMaster sent a response that could not be read (HTTP ${response.status}).`);
  }
  if (!response.ok || body.error) {
    throw new RecurringApiError(
      describeGmError(body.error) || `GymMaster answered with an error (HTTP ${response.status}).`,
    );
  }
  return body;
}

/** Log in as the member. The token is short-lived, so it is never stored. */
async function loginAsMember(gymmasterId: string): Promise<string> {
  const body = await gmRequest<GmLoginBody>("/login", {
    method: "POST",
    body: { memberid: Number(gymmasterId) },
  });
  const token = body.result?.token;
  if (!token) throw new RecurringApiError("GymMaster did not return a member token.");
  return token;
}

/** Everything the member still owes: the posting ids and the total text. */
async function getOutstanding(token: string): Promise<{ postingIds: number[]; owing: string }> {
  const body = await gmRequest<GmBalanceBody>("/member/outstandingbalance", { method: "GET", token });
  const ids = (body.result ?? [])
    .map((item) => item.postingid)
    .filter((id): id is number => typeof id === "number");
  return { postingIds: [...new Set(ids)], owing: body.owingamount?.trim() ?? "" };
}

/** Ask GymMaster for a payment link that pays the given postings. */
async function createPayment(
  token: string,
  postingIds: number[],
): Promise<{ paymentUrl: string; transactionRef: string }> {
  const body = await gmRequest<GmPaymentBody>("/member/outstandingbalance", {
    method: "POST",
    token,
    body: { postingids: postingIds, make_payment: 1 },
  });
  if (!body.payment_url || !body.transaction_ref) {
    throw new RecurringApiError("GymMaster did not return a payment link.");
  }
  return { paymentUrl: body.payment_url, transactionRef: body.transaction_ref };
}

/** One email through the internal email service. Throws a RecurringApiError with a readable message. */
async function sendEmail(message: {
  subject: string;
  template: string;
  payload: Record<string, string>;
  reference: string;
}) {
  const key = process.env.INTERNAL_SECRET_KEY;
  if (!key) {
    throw new RecurringApiError(
      "INTERNAL_SECRET_KEY is not set.",
      "Add INTERNAL_SECRET_KEY to .env.local, then restart the dev server.",
    );
  }
  const baseUrl = (process.env.EMAIL_API_BASE_URL ?? DEFAULT_EMAIL_BASE_URL).replace(/\/$/, "");

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/helper/send-email`, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: "application/json", "Content-Type": "application/json", "X-Api-Key": key },
      body: JSON.stringify({
        to: [TEST_EMAIL],
        subject: message.subject,
        template: message.template,
        payload: message.payload,
        source_module: "recurring-dashboard",
        source_reference_id: message.reference,
      }),
    });
  } catch {
    throw new RecurringApiError(
      `Could not reach the email service at ${baseUrl}.`,
      "Check that it is running, or set EMAIL_API_BASE_URL in .env.local.",
    );
  }

  if (!response.ok) {
    let detail = "";
    try {
      detail = (await response.text()).trim().slice(0, 240);
    } catch {
      // the status alone is still useful
    }
    throw new RecurringApiError(
      detail
        ? `The email service answered with an error (HTTP ${response.status}): ${detail}`
        : `The email service answered with an error (HTTP ${response.status}).`,
    );
  }
}

/** Email the payment link (the Retry email). */
function emailPaymentLink(
  link: { paymentUrl: string; transactionRef: string },
  input: Pick<PaymentLinkInput, "memberName" | "reference">,
) {
  return sendEmail({
    subject: "Retry your recurring payment",
    template: "recurring_autodebet/recurring_payment_retry",
    payload: { payment_url: link.paymentUrl, transaction_ref: link.transactionRef, fullname: input.memberName },
    reference: input.reference,
  });
}

/**
 * Save the retry in the recurring API, so it shows up in the cycle's retries.
 * POST /membership/v1/recurring/cycles/retries  { reff_id, cycle_id, member_name, price }
 */
async function recordRetry(
  transactionRef: string,
  input: Pick<PaymentLinkInput, "cycleId" | "memberName" | "amountDue">,
) {
  if (!/^\d+$/.test(input.cycleId)) {
    throw new RecurringApiError("This case has no billing cycle id, so the retry was not recorded.");
  }
  const body = await callApi<{ status: boolean; message: string }>("/membership/v1/recurring/cycles/retries", {
    body: {
      reff_id: transactionRef,
      cycle_id: Number(input.cycleId),
      member_name: input.memberName,
      price: input.amountDue,
    },
  });
  if (!body) throw new RecurringApiError("The API could not find the retries endpoint (HTTP 404).");

  // The API has the retry now: bring the Recovery page's copy up to date (count now, full reload later).
  noteRetryRecorded(input.cycleId);
}

/** The two emails the Remind button can send. Neither contains a payment link. */
const REMINDER_EMAIL = {
  due: {
    subject: "Reminder: your recurring payment is due",
    template: "recurring_autodebet/recurring_payment_reminder",
  },
  suspended: {
    subject: "Your recurring payment is suspended",
    template: "recurring_autodebet/recurring_payment_suspend",
  },
};

/**
 * The Remind flow: just one email. No GymMaster calls and no payment link. Suspended cases get
 * the suspension notice instead of the "payment is due" reminder.
 * Returns the outcome instead of throwing.
 */
export async function sendReminder(input: ReminderInput): Promise<ReminderResult> {
  try {
    await sendEmail({
      ...(input.suspended ? REMINDER_EMAIL.suspended : REMINDER_EMAIL.due),
      payload: { fullname: input.memberName },
      reference: input.reference,
    });
  } catch (error) {
    return {
      ok: false,
      message: error instanceof RecurringApiError ? error.message : "Something went wrong.",
      hint: error instanceof RecurringApiError ? error.hint : undefined,
    };
  }
  return { ok: true, email: TEST_EMAIL };
}

function fail(
  step: PaymentLinkStep,
  error: unknown,
  extra?: { paymentUrl: string; transactionRef: string },
): PaymentLinkResult {
  return {
    ok: false,
    step,
    message: error instanceof RecurringApiError ? error.message : "Something went wrong.",
    hint: error instanceof RecurringApiError ? error.hint : undefined,
    ...extra,
  };
}

/**
 * The whole Retry flow:
 *   1. log in as the member (GymMaster)   2. read what they owe   3. create a payment link for
 *   all of it   4. email the link.
 * Returns the outcome instead of throwing. If only the email fails, the link is returned too.
 */
export async function sendPaymentLink(input: PaymentLinkInput): Promise<PaymentLinkResult> {
  if (!/^\d+$/.test(input.gymmasterId)) {
    return { ok: false, step: "input", message: "This case has no GymMaster member id." };
  }

  let token: string;
  try {
    token = await loginAsMember(input.gymmasterId);
  } catch (error) {
    return fail("login", error);
  }

  let outstanding: { postingIds: number[]; owing: string };
  try {
    outstanding = await getOutstanding(token);
  } catch (error) {
    return fail("balance", error);
  }
  if (outstanding.postingIds.length === 0) {
    return {
      ok: false,
      step: "nothing",
      message: "This member has nothing outstanding in GymMaster, so there is nothing to pay.",
      hint: "They may have paid already. Use Refresh data to update the list.",
    };
  }

  let link: { paymentUrl: string; transactionRef: string };
  try {
    link = await createPayment(token, outstanding.postingIds);
  } catch (error) {
    return fail("payment", error);
  }

  try {
    await emailPaymentLink(link, input);
  } catch (error) {
    return fail("email", error, link);
  }

  // The email is out, so a failure here must not look like the whole flow failed (or Try again
  // would email the member twice). It is reported as a warning instead.
  let recordError: string | undefined;
  try {
    await recordRetry(link.transactionRef, input);
  } catch (error) {
    recordError = error instanceof RecurringApiError ? error.message : "Something went wrong.";
  }

  return {
    ok: true,
    ...link,
    itemCount: outstanding.postingIds.length,
    owing: outstanding.owing,
    email: TEST_EMAIL,
    ...(recordError ? { recordError } : {}),
  };
}

type GmCheckBody = GmBody & { result?: unknown };

/** The v2 portal base: the same host as GM_BASE_URL, with /api/v1 swapped for /api/v2. */
function gmV2BaseUrl(): string {
  const v1 = (process.env.GM_BASE_URL ?? DEFAULT_GM_BASE_URL).replace(/\/$/, "");
  return v1.replace(/\/api\/v1$/, "/api/v2");
}

/**
 * GET with a JSON body. Node's fetch refuses that, but GymMaster's transaction check requires it
 * (the same shape Postman sends).
 */
function gmGetWithJsonBody<T extends GmBody>(url: string, token: string, payload: unknown): Promise<T> {
  const apiKey = process.env.GM_API_KEY;
  if (!apiKey) {
    return Promise.reject(
      new RecurringApiError("GM_API_KEY is not set.", "Add GM_API_KEY to .env.local, then restart the dev server."),
    );
  }
  const data = JSON.stringify(payload);

  return new Promise((resolve, reject) => {
    const req = https.request(
      url,
      {
        method: "GET",
        timeout: TIMEOUT_MS,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(data),
          "X-GM-API-KEY": apiKey,
          "X-GM-AUTH": token,
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let body: T;
          try {
            body = JSON.parse(text) as T;
          } catch {
            reject(new RecurringApiError(`GymMaster sent a response that could not be read (HTTP ${res.statusCode}).`));
            return;
          }
          if ((res.statusCode ?? 500) >= 400 || body.error) {
            reject(
              new RecurringApiError(
                describeGmError(body.error) || `GymMaster answered with an error (HTTP ${res.statusCode}).`,
              ),
            );
            return;
          }
          resolve(body);
        });
      },
    );
    req.on("timeout", () => req.destroy());
    req.on("error", () =>
      reject(new RecurringApiError("Could not reach GymMaster.", "Check the network connection, then try again.")),
    );
    req.write(data);
    req.end();
  });
}

/**
 * Ask GymMaster whether this payment link has been paid.
 * GET /api/v2/transaction/check with body { transaction_ref }.
 */
async function checkTransaction(token: string, transactionRef: string): Promise<string> {
  const body = await gmGetWithJsonBody<GmCheckBody>(`${gmV2BaseUrl()}/transaction/check`, token, {
    transaction_ref: transactionRef,
  });
  return typeof body.result === "string" ? body.result.trim() : "";
}

/**
 * Check one retry's payment, and when GymMaster says it was paid, record that on the cycle.
 * Returns the outcome instead of throwing. A "not paid" answer is a normal result, not a failure.
 */
export async function checkPayment(input: CheckPaymentInput): Promise<CheckPaymentResult> {
  if (!/^\d+$/.test(input.gymmasterId)) {
    return { ok: false, message: "This case has no GymMaster member id." };
  }
  if (!/^\d+$/.test(input.cycleId)) {
    return { ok: false, message: "This case has no billing cycle id." };
  }
  const transactionRef = input.transactionRef.trim();
  if (!/^[A-Za-z0-9]+$/.test(transactionRef) || transactionRef.length > 80) {
    return { ok: false, message: "This retry has no transaction reference to check." };
  }

  let token: string;
  try {
    token = await loginAsMember(input.gymmasterId);
  } catch (error) {
    return {
      ok: false,
      message: error instanceof RecurringApiError ? error.message : "Could not log in to GymMaster.",
      hint: error instanceof RecurringApiError ? error.hint : undefined,
    };
  }

  let result: string;
  try {
    result = await checkTransaction(token, transactionRef);
  } catch (error) {
    return {
      ok: false,
      message: error instanceof RecurringApiError ? error.message : "Could not check the payment.",
      hint: error instanceof RecurringApiError ? error.hint : undefined,
    };
  }

  // GymMaster answers "success" or "failed." (with a trailing dot).
  if (result.toLowerCase().replace(/\.+$/, "") !== "success") {
    return { ok: true, paid: false, result: result || "Unknown" };
  }

  try {
    const body = await callApi<{ status: boolean; message: string }>(
      "/membership/v1/recurring/cycles/retries/success",
      { body: { cycle_id: Number(input.cycleId), reff_id: transactionRef, note: "Payment confirmed in GymMaster" } },
    );
    if (!body) throw new RecurringApiError("The API could not find the retry success endpoint (HTTP 404).");
    notePaymentConfirmed();
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof RecurringApiError
          ? `GymMaster says this was paid, but it was not recorded: ${error.message}`
          : "GymMaster says this was paid, but it was not recorded.",
      hint: error instanceof RecurringApiError ? error.hint : undefined,
    };
  }

  return { ok: true, paid: true };
}
