"use server";

import {
  type CheckPaymentInput,
  type CheckPaymentResult,
  type PaymentLinkInput,
  type PaymentLinkResult,
  type ReminderInput,
  type ReminderResult,
  TEST_GYMMASTER_ID,
} from "./paymentLink";
import { checkPayment, sendPaymentLink, sendReminder } from "./paymentLinkApi";

// TODO: when login exists, check in both actions that the signed-in user is allowed to do this.

/** Called by the Retry popup. Runs on the server so the GymMaster and email keys stay private. */
export async function sendRetryPaymentLink(input: PaymentLinkInput): Promise<PaymentLinkResult> {
  return sendPaymentLink({
    // TEMPORARY (testing): always the test member. Use `input.gymmasterId` once testing is done.
    gymmasterId: TEST_GYMMASTER_ID,
    memberName: String(input.memberName ?? "").trim().slice(0, 120),
    reference: String(input.reference ?? "").trim().slice(0, 120),
    cycleId: String(input.cycleId ?? "").trim(),
    amountDue: String(input.amountDue ?? "").trim(),
  });
}

/**
 * Called by "Check payment" on a retry attempt: asks GymMaster, and records the retry as paid
 * when the answer is success.
 */
export async function checkRetryPayment(input: CheckPaymentInput): Promise<CheckPaymentResult> {
  return checkPayment({
    // TEMPORARY (testing): the link was created for the test member, so the check logs in as them too.
    gymmasterId: TEST_GYMMASTER_ID,
    cycleId: String(input.cycleId ?? "").trim(),
    transactionRef: String(input.transactionRef ?? "").trim().slice(0, 80),
  });
}

/** Called by the Remind popup: sends the reminder email only. */
export async function sendPaymentReminder(input: ReminderInput): Promise<ReminderResult> {
  return sendReminder({
    suspended: input.suspended === true,
    memberName: String(input.memberName ?? "").trim().slice(0, 120),
    reference: String(input.reference ?? "").trim().slice(0, 120),
  });
}
