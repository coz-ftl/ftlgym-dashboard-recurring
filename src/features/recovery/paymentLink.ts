// Emails sent from the Payment Recovery page. Server code is in ./paymentLinkApi.ts; this file is
// safe to import from client components.
//
//   Retry:  create a GymMaster payment link for everything the member still owes and email it.
//   Remind: just email a payment reminder (no GymMaster calls, no link).

/**
 * TEMPORARY, while this feature is being tested: every email is sent to this address.
 * Later, use the member's own email (`email_member` in the recovery API) instead.
 */
export const TEST_EMAIL = "kosasih.wahid@ftlgym.com";

/**
 * TEMPORARY, while this feature is being tested: the payment link is always created for this
 * GymMaster member, whichever case Retry was clicked on. Later, use the case's own `gymmasterId`.
 */
export const TEST_GYMMASTER_ID = "131763";

/** What the Retry popup sends to the server. */
export type PaymentLinkInput = {
  /** The member's GymMaster id. Ignored while TEST_GYMMASTER_ID is in use (see paymentLinkAction.ts). */
  gymmasterId: string;
  /** The member's full name, shown in the email (payload `fullname`). */
  memberName: string;
  /** Saved with the email so it can be traced back to the case (the billing cycle id). */
  reference: string;
  /** The billing cycle the retry belongs to; used to record the retry. Empty when unknown. */
  cycleId: string;
  /** The amount due on the case, recorded with the retry. */
  amountDue: string;
};

/** Which step of the flow a failure happened in. */
export type PaymentLinkStep = "input" | "login" | "balance" | "nothing" | "payment" | "email";

/** Returned (not thrown) so the error text survives a production build. */
export type PaymentLinkResult =
  | {
      ok: true;
      paymentUrl: string;
      transactionRef: string;
      /** How many outstanding items the link pays. */
      itemCount: number;
      /** Total owed as GymMaster writes it, e.g. "Rp99.000,00". */
      owing: string;
      /** Where the email went. */
      email: string;
      /**
       * Set when the email was sent but saving the retry in the recurring API failed. The link is
       * still valid, so this is a warning, not a failure.
       */
      recordError?: string;
    }
  | {
      ok: false;
      step: PaymentLinkStep;
      message: string;
      hint?: string;
      /** Set when the link was created but the email failed, so staff can still send it by hand. */
      paymentUrl?: string;
      transactionRef?: string;
    };

/** What the Remind popup sends to the server. */
export type ReminderInput = {
  /**
   * True when the case is suspended (all retries used): the member gets the "your recurring
   * payment is suspended" email instead of the "payment is due" reminder.
   */
  suspended: boolean;
  /** The member's full name, shown in the email (payload `fullname`). */
  memberName: string;
  /** Saved with the email so it can be traced back to the case (the billing cycle id). */
  reference: string;
};

/** What the "Check payment" button on a retry attempt sends to the server. */
export type CheckPaymentInput = {
  /** The member's GymMaster id. Ignored while TEST_GYMMASTER_ID is in use. */
  gymmasterId: string;
  /** The billing cycle the retry belongs to. */
  cycleId: string;
  /** GymMaster `transaction_ref`, stored on the retry as `reff_id`. */
  transactionRef: string;
};

/**
 * Returned (not thrown) so the error text survives a production build.
 * `paid` is true only after GymMaster reports success AND the recurring API has recorded it.
 */
export type CheckPaymentResult =
  | { ok: true; paid: true }
  | { ok: true; paid: false; /** GymMaster's answer, e.g. "failed." */ result: string }
  | { ok: false; message: string; hint?: string };

/** Returned (not thrown) so the error text survives a production build. */
export type ReminderResult =
  | { ok: true; /** Where the email went. */ email: string }
  | { ok: false; message: string; hint?: string };
