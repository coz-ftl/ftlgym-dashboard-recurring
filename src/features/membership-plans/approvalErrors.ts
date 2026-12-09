/** True when the approvals API says this package already has a pending insert. */
export function isDuplicatePendingApproval(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("exists for this target") ||
    lower.includes("already exists") ||
    lower.includes("already pending") ||
    lower.includes("recurring.approval.400")
  );
}

/** Short, user-facing copy for approval submit failures. */
export function friendlyApprovalSubmitError(message: string): string {
  if (isDuplicatePendingApproval(message)) {
    return "This plan already has a pending approval. Open Approvals to review it.";
  }
  // Avoid dumping raw JSON / stack-like payloads into the toast.
  if (message.trim().startsWith("{") || message.includes('"message_i18n"')) {
    return "Couldn’t submit this plan for approval. Try again, or check Approvals.";
  }
  return message;
}
