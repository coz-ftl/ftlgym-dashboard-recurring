/** True when the approvals API says this target already has a pending request. */
export function isDuplicatePendingApproval(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("exists for this target") ||
    lower.includes("already exists") ||
    lower.includes("already pending") ||
    lower.includes("recurring.approval.400")
  );
}

/** Short, user-facing copy for Price Protection approval submit failures. */
export function friendlyPriceProtectionApprovalError(message: string): string {
  if (isDuplicatePendingApproval(message)) {
    return "Price Protection already has a pending approval. Open Approvals to review it.";
  }
  if (message.trim().startsWith("{") || message.includes('"message_i18n"')) {
    return "Couldn’t submit Price Protection for approval. Try again, or check Approvals.";
  }
  return message;
}
