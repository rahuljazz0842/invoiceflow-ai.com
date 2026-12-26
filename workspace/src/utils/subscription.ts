export type SubscriptionStatus = {
  adminBlocked?: boolean;
  manualGrant?: boolean;
  active: boolean;
  daysLeft: number;
  trialEndsAt: string;
  paidUntil: string | null;
  trialActive: boolean;
  paidActive: boolean;
  billingEnabled: boolean;
  noticeSeen: boolean;
  productId: string | null;
  renews: boolean | null;
  checkoutReady?: boolean;
  internationalEnabled?: boolean;
  paymentEnvironment?: "test" | "live";
  provider?: "razorpay" | "gumroad";
  gumroadLinked?: boolean;
  gumroadCheckedAt?: string;
  gumroadAccessUntil?: string;
  gumroadEndsAt?: string | null;
  gumroadRecurrence?: "monthly" | "yearly";
  membershipMode?: "recurring" | "prepaid" | null;
  hasRecurring?: boolean;
  cancelPending?: boolean;
};
export function canChooseRazorpayPlan(status?: SubscriptionStatus) {
  return Boolean(
    status &&
    !status.paidActive &&
    !status.hasRecurring &&
    !status.adminBlocked,
  );
}
export function subscriptionSummary(status: SubscriptionStatus) {
  if (status.adminBlocked)
    return {
      title: "Access restricted",
      detail:
        "Your workspace access was restricted by an administrator. Contact support for help.",
    };
  if (status.paidActive && status.provider === "gumroad")
    return {
      title: "Pro membership active",
      detail: status.gumroadEndsAt
        ? `Access ends ${new Date(status.gumroadEndsAt).toLocaleDateString()}`
        : "Your membership is verified.",
    };
  if (status.paidActive && status.manualGrant)
    return {
      title: "Pro membership active",
      detail: "Access granted by your administrator.",
    };
  if (status.paidActive)
    return {
      title: "Pro membership active",
      detail: status.cancelPending
        ? "Renewal canceled · access continues until the end of your paid period"
        : status.membershipMode === "prepaid"
          ? "Pay-once membership · no automatic renewal"
          : status.renews === false
            ? "Canceled · access continues until the end of your paid period"
            : "Your paid workspace access is active",
    };
  if (status.hasRecurring && !status.cancelPending)
    return {
      title: "Subscription · first payment pending",
      detail:
        "Your subscription is awaiting its first full payment. Refresh payment status to check activation.",
    };
  if (status.trialActive)
    return {
      title: "Free trial · not subscribed",
      detail: `${status.daysLeft} ${status.daysLeft === 1 ? "day" : "days"} remaining in your trial`,
    };
  return {
    title: "Not subscribed",
    detail: status.billingEnabled
      ? "Your trial has ended. Sign in with an account that has active access."
      : "Your trial has ended. Purchases are not available yet; workspace access remains open.",
  };
}
