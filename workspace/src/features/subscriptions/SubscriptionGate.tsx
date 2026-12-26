import { useEffect } from "react";
import { router, usePathname } from "expo-router";
import { useSubscription } from "../../hooks/useSubscription";
import { subscriptionsEnabled } from "../../services/subscriptions";

const accountPages = new Set([
  "/admin",
  "/announcements",
  "/subscription",
  "/more",
  "/settings",
  "/help",
  "/terms",
  "/privacy",
  "/delete-account",
]);
export function SubscriptionGate() {
  const path = usePathname();
  const { data } = useSubscription();
  useEffect(() => {
    if (
      data &&
      (subscriptionsEnabled || data.billingEnabled) &&
      !data.active &&
      !accountPages.has(path) &&
      !path.startsWith("/auth/")
    )
      router.replace("/subscription");
  }, [data, path]);
  return null;
}
