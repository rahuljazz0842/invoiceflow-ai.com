import { requireSupabase } from "../lib/supabase";
import type { SubscriptionStatus } from "../utils/subscription";
export type { SubscriptionStatus } from "../utils/subscription";
export const subscriptionsEnabled =
  import.meta.env.EXPO_PUBLIC_SUBSCRIPTIONS_ENABLED === "true";
export class SubscriptionRequiredError extends Error {}
async function requestGumroad(
  body: object,
): Promise<{ linked: boolean; active?: boolean }> {
  const { data, error } = await requireSupabase().functions.invoke(
    "gumroad-membership",
    { body },
  );
  let message = data?.error;
  if (error && !message && error.context instanceof Response)
    message = (await error.context.json().catch(() => null))?.error;
  if (error || message)
    throw new Error(
      typeof message === "string"
        ? message
        : "Gumroad verification is unavailable. Please try again.",
    );
  return data;
}
export const refreshGumroad = (force = false) =>
  requestGumroad({ action: "refresh", force });
let gumroadRefresh: Promise<unknown> | null = null;
export async function subscriptionStatus(): Promise<SubscriptionStatus> {
  const { data, error } = await requireSupabase().rpc("subscription_status");
  if (error) throw error;
  const status = data as SubscriptionStatus;
  if (
    status.gumroadLinked &&
    (!status.gumroadCheckedAt ||
      Date.now() - Date.parse(status.gumroadCheckedAt) > 3600000)
  ) {
    if (!gumroadRefresh)
      gumroadRefresh = refreshGumroad().finally(() => {
        gumroadRefresh = null;
      });
    try {
      await gumroadRefresh;
      const latest = await requireSupabase().rpc("subscription_status");
      if (!latest.error) return latest.data as SubscriptionStatus;
    } catch {
      /* Server lease still decides access during provider outages. */
    }
  }
  return status;
}
export async function acknowledgeSubscriptionNotice() {
  const { error } = await requireSupabase().rpc(
    "acknowledge_subscription_notice",
  );
  if (error)
    throw new Error("Couldn’t save your preference. Please try again.");
}

