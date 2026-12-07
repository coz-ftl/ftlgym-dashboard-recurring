/**
 * Notification templates — the messages members receive across the AutoPay lifecycle.
 * Edits are kept in localStorage until a real API exists.
 */

export const NOTIFICATION_STORAGE_KEY = "ftl-autopay-notification-templates";

export const CHANNELS = ["Push", "Email", "In-app"] as const;
export type Channel = (typeof CHANNELS)[number];

export type TemplateStatus = "Active" | "Draft";

export type NotificationTemplate = {
  /** Stable id used for storage and the backend template key. */
  key: string;
  event: string;
  channels: Channel[];
  trigger: string;
  status: TemplateStatus;
  title: string;
  body: string;
};

/** What the editor can change. Event, trigger and status are shown but fixed. */
export type TemplateDraft = {
  title: string;
  body: string;
  channels: Channel[];
};

export const NOTIFICATION_TEMPLATES: NotificationTemplate[] = [
  {
    key: "autopay_welcome",
    event: "Registration Success",
    channels: ["Push", "Email"],
    trigger: "On activation",
    status: "Active",
    title: "Welcome to FTL Monthly AutoPay",
    body: "Hi {member_name}, your {plan_name} membership is active. Next payment: {amount} on {billing_date}.",
  },
  {
    key: "autopay_upcoming",
    event: "Upcoming Payment",
    channels: ["Push"],
    trigger: "22nd, before the 25th run",
    status: "Active",
    title: "Payment coming up on {billing_date}",
    body: "We’ll charge {amount} to {card_brand} •••• {card_last4} on {billing_date}. It covers {period}.",
  },
  {
    key: "autopay_paid",
    event: "Payment Success",
    channels: ["Push", "Email"],
    trigger: "After successful charge",
    status: "Active",
    title: "Payment received",
    body: "{amount} paid. Your membership is covered for {period}. Your receipt is in the app.",
  },
  {
    key: "autopay_failed",
    event: "Payment Failure",
    channels: ["Push", "Email"],
    trigger: "Immediately",
    status: "Active",
    title: "Payment needs attention",
    body: "We couldn’t charge {amount}. Update your card or pay by {deadline} to keep your access.",
  },
  {
    key: "autopay_grace",
    event: "Grace Period Reminder",
    channels: ["Push", "Email"],
    trigger: "4th and 6th",
    status: "Active",
    title: "{days_left} days left to pay",
    body: "Your payment of {amount} is still pending. Pay by {deadline} to avoid suspension.",
  },
  {
    key: "autopay_suspended",
    event: "Suspension",
    channels: ["Push", "Email", "In-app"],
    trigger: "8th at 00:00",
    status: "Active",
    title: "Membership suspended",
    body: "Pay {amount} to reactivate instantly. Your price and billing date stay the same.",
  },
  {
    key: "autopay_reactivated",
    event: "Reactivation",
    channels: ["Push"],
    trigger: "After payment",
    status: "Active",
    title: "You’re active again",
    body: "Thanks, {member_name}! Your access is back. Next payment: {billing_date}.",
  },
  {
    key: "autopay_card_expiry",
    event: "Card Expiration",
    channels: ["Push", "Email"],
    trigger: "30 and 7 days before",
    status: "Active",
    title: "Your card expires soon",
    body: "{card_brand} •••• {card_last4} expires soon. Update it before {billing_date} to avoid a failed payment.",
  },
  {
    key: "autopay_off",
    event: "AutoPay Cancellation",
    channels: ["Push", "Email"],
    trigger: "On turn-off",
    status: "Active",
    title: "AutoPay turned off",
    body: "No more automatic charges. Your access stays until {paid_until}. Your price protection has ended.",
  },
  {
    key: "autopay_protection_end",
    event: "Price Protection Expiration",
    channels: ["Email", "In-app"],
    trigger: "60 and 30 days before",
    status: "Draft",
    title: "Your protected price ends {protection_end}",
    body: "From the following month your price moves to the current list price. Questions? Contact us in the app.",
  },
];

/** Sample values used to fill variables in the preview. */
export const TEMPLATE_VARIABLES: Record<string, string> = {
  member_name: "Dewi",
  plan_name: "Blue Monthly",
  amount: "Rp499.000",
  billing_date: "25 Jun 2027",
  period: "1 – 31 Jul 2027",
  card_brand: "Visa",
  card_last4: "4242",
  deadline: "7 Jul 2027",
  days_left: "2",
  paid_until: "31 Jul 2027",
  protection_end: "10 Dec 2029",
};

export function fillVariables(text: string): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) => TEMPLATE_VARIABLES[name] ?? match);
}

export function defaultDraft(template: NotificationTemplate): TemplateDraft {
  return { title: template.title, body: template.body, channels: template.channels };
}

export function sameDraft(a: TemplateDraft, b: TemplateDraft): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function loadTemplateOverrides(): Record<string, TemplateDraft> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TemplateDraft>) : {};
  } catch {
    return {};
  }
}

export function saveTemplateOverrides(overrides: Record<string, TemplateDraft>): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(overrides));
}
