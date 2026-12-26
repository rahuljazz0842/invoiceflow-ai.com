import { useState } from "react";
import { router } from "expo-router";
import { Sparkles } from "@/src/components/icons";
import { IconTile } from "../../components/Brand";
import { Modal, Label, Button } from "../../components/ui";
import { useSubscription } from "../../hooks/useSubscription";
import { acknowledgeSubscriptionNotice } from "../../services/subscriptions";
import { queryClient } from "../../lib/query";

export function SubscriptionWelcome() {
  const { data } = useSubscription();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function close(viewPlans = false) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await acknowledgeSubscriptionNotice();
      await queryClient.invalidateQueries({ queryKey: ["subscription"] });
      if (viewPlans) router.push("/subscription");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <Modal
      title="Welcome to InvoiceFlow Pro"
      visible={Boolean(
        data &&
        !data.noticeSeen &&
        !data.paidActive &&
        !data.hasRecurring &&
        !data.adminBlocked,
      )}
      onClose={() => void close()}
    >
      <IconTile icon={Sparkles} size={60} />
      <Label size={24} weight="700">
        {data?.paidActive
          ? "Your Pro access is active"
          : data?.trialActive
            ? "Your free trial is ready"
            : "Check your workspace access"}
      </Label>
      <Label>
        Create invoices, manage clients, track payments and expenses, and see
        your business performance.
      </Label>
      <Label>
        {data?.paidActive
          ? "You can check your membership status in More → Subscription."
          : data?.trialActive
            ? `You have ${data.daysLeft} ${data.daysLeft === 1 ? "day" : "days"} left. Your trial ends on ${new Date(data.trialEndsAt).toLocaleDateString()}.`
            : "Your free trial has ended. Check your account access in More → Subscription."}
      </Label>
      <Label muted>
        The free trial ends automatically. Sign in with your existing InvoiceFlow account to check your access.
      </Label>
      {Boolean(error) && <Label>{error}</Label>}
      <Button
        title={data?.paidActive ? "Continue to workspace" : "Continue"}
        loading={saving}
        onPress={() => void close()}
      />
      <Button
        title="View subscription details"
        variant="secondary"
        disabled={saving}
        onPress={() => void close(true)}
      />
    </Modal>
  );
}

