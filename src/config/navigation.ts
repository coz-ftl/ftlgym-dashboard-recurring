export type NavIcon =
  | "dashboard"
  | "subscriptions"
  | "transactions"
  | "recovery"
  | "reports"
  | "plans"
  | "billing"
  | "recoveryRules"
  | "paymentMethods"
  | "protection"
  | "eligibility"
  | "cancellation"
  | "notifications"
  | "system"
  | "audit"
  | "approvals";

export type NavItem = {
  id: string;
  label: string;
  /** Page heading (can differ from the sidebar label). */
  title: string;
  description: string;
  href: string;
  icon: NavIcon;
  /** Static count shown as a gold pill (sample data from the prototype). */
  badge?: string;
};

export type NavGroup = {
  title: string;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    title: "Operations",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        title: "AutoPay Overview",
        description:
          "Recurring membership performance across clubs.",
        href: "/dashboard",
        icon: "dashboard",
      },
      {
        id: "subscriptions",
        label: "Subscriptions",
        title: "Subscriptions",
        description:
          "Every Monthly AutoPay subscription, with subscription and payment status shown separately.",
        href: "/subscriptions",
        icon: "subscriptions",
      },
      {
        id: "transactions",
        label: "Transactions",
        title: "Transactions",
        description:
          "Every AutoPay charge, retry and refund, with gateway reference and reconciliation status.",
        href: "/transactions",
        icon: "transactions",
      },
      {
        id: "recovery-queue",
        label: "Payment Recovery",
        title: "Payment Recovery",
        description: "Failed recurring payments by stage, using the current Recovery Rules.",
        href: "/recovery-queue",
        icon: "recovery",
        badge: "8",
      },
      {
        id: "reports",
        label: "Reports",
        title: "Reports & Analytics",
        description:
          "AutoPay performance by month, membership type and club.",
        href: "/reports",
        icon: "reports",
      },
    ],
  },
  {
    title: "Configuration",
    items: [
      {
        id: "membership-plans",
        label: "Membership Plans",
        title: "Membership Plans",
        description:
          "Plans members can buy with Monthly AutoPay in the FTL Stride App. Price and protection changes go to Director approval before they take effect.",
        href: "/membership-plans",
        icon: "plans",
      },
      {
        id: "billing-rules",
        label: "Billing Rules",
        title: "Billing Rules",
        description:
          "Months follow the calendar. The first month is prorated by day; every full month is charged from the run day before it starts and is due on the 1st.",
        href: "/billing-rules",
        icon: "billing",
      },
      {
        id: "recovery-rules",
        label: "Recovery Rules",
        title: "Recovery Rules",
        description:
          "What happens after a recurring payment fails: grace period, automatic retries, suspension and reactivation.",
        href: "/recovery-rules",
        icon: "recoveryRules",
      },
      {
        id: "payment-methods",
        label: "Payment Methods",
        title: "Payment Methods",
        description:
          "Which cards members can use, and how card data is verified and protected.",
        href: "/payment-methods",
        icon: "paymentMethods",
      },
      {
        id: "price-protection",
        label: "Price Protection",
        title: "Price Protection",
        description:
          "How long an AutoPay member keeps their agreed monthly price, and what ends it.",
        href: "/price-protection",
        icon: "protection",
      },
      {
        id: "member-eligibility",
        label: "Member Eligibility",
        title: "Member Eligibility",
        description:
          "Who can start Monthly AutoPay, and how each member type is onboarded and charged at sign-up.",
        href: "/member-eligibility",
        icon: "eligibility",
      },
      {
        id: "cancellation-rules",
        label: "Cancellation Rules",
        title: "Cancellation Rules",
        description:
          "The minimum commitment, when members can cancel in the app, and what happens to access, billing and price protection.",
        href: "/cancellation-rules",
        icon: "cancellation",
      },
      {
        id: "notifications",
        label: "Notifications",
        title: "Notifications",
        description:
          "Messages members receive across the AutoPay lifecycle. Variables fill in automatically.",
        href: "/notifications",
        icon: "notifications",
      },
      {
        id: "system-settings",
        label: "System Settings",
        title: "System Settings",
        description:
          "Integrations, webhooks, retry queue and emergency controls. Secrets are never shown in full.",
        href: "/system-settings",
        icon: "system",
      },
    ],
  },
  {
    title: "Governance",
    items: [
      {
        id: "audit-log",
        label: "Audit Log",
        title: "Audit Log",
        description:
          "Every configuration and administrative change, who made it, why, and whether it was approved.",
        href: "/audit-log",
        icon: "audit",
      },
      {
        id: "approvals",
        label: "Approvals",
        title: "Approvals",
        description:
          "Sensitive pricing, billing and membership changes waiting for a decision.",
        href: "/approvals",
        icon: "approvals",
        badge: "2",
      },
    ],
  },
];

export const allNavItems: NavItem[] = navGroups.flatMap((g) => g.items);

export function getNavItem(id: string): NavItem {
  const item = allNavItems.find((i) => i.id === id);
  if (!item) throw new Error(`Unknown nav item: ${id}`);
  return item;
}

/** Subscription detail lives under /subscriptions/[id] and keeps "Subscriptions" active. */
export const subscriptionDetail = {
  title: "Subscription Detail",
  description: "Member, subscription and payment details for one AutoPay subscription.",
};

export type NavMatch = { group: NavGroup; item: NavItem; isDetail: boolean };

export function matchPath(pathname: string | null): NavMatch | null {
  if (!pathname) return null;
  for (const group of navGroups) {
    for (const item of group.items) {
      if (pathname === item.href) return { group, item, isDetail: false };
      if (pathname.startsWith(item.href + "/")) return { group, item, isDetail: true };
    }
  }
  return null;
}
