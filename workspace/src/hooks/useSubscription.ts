import { useEffect } from "react";
import { AppState } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useData } from "./useData";
import {
  subscriptionStatus,
  SubscriptionRequiredError,
} from "../services/subscriptions";
import { firebaseAuth } from "../lib/firebase";
import { mockMode } from "../constants/brand";
import { queryClient } from "../lib/query";
import { withTimeout } from "../lib/timeout";
import { useMembershipAppearance } from "../store/membershipAppearance";

export function useSubscription() {
  const workspace = useData();
  const uid = firebaseAuth.currentUser?.uid;
  const enabled =
    !mockMode &&
    Boolean(uid) &&
    (workspace.isSuccess ||
      workspace.error instanceof SubscriptionRequiredError);
  const result = useQuery({
    queryKey: ["subscription", uid],
    queryFn: () => withTimeout(subscriptionStatus()),
    enabled,
    retry: false,
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
  useEffect(() => {
    if (result.data && uid)
      useMembershipAppearance.getState().set(uid, result.data.paidActive);
  }, [uid, result.data]);
  useEffect(() => {
    if (!enabled) return;
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void queryClient.invalidateQueries({ queryKey: ["subscription", uid] });
        void queryClient.invalidateQueries({ queryKey: ["business-data"] });
      }
    });
    return () => listener.remove();
  }, [enabled, uid]);
  useEffect(() => {
    if (result.data?.billingEnabled && !result.data.active)
      void queryClient.invalidateQueries({ queryKey: ["business-data"] });
  }, [result.data?.billingEnabled, result.data?.active]);
  return { ...result, error: result.error ?? workspace.error };
}
