import { router } from "expo-router";
import { Crown } from "@/src/components/icons";
import { IconTile } from "../../components/Brand";
import { Card, Label, Row, Button, Skeleton } from "../../components/ui";
import { useSubscription } from "../../hooks/useSubscription";
import { subscriptionSummary } from "../../utils/subscription";
import { mockMode } from "../../constants/brand";

export function SubscriptionCard() {
  const { data, error, isFetching, refetch } = useSubscription();
  const summary = data ? subscriptionSummary(data) : null;
  return (
    <Card>
      <Row>
        <IconTile icon={Crown} size={48} />
        <Label size={20} weight="700">
          Subscription
        </Label>
      </Row>
      {mockMode ? (
        <Label>Demo workspace · no paid subscription</Label>
      ) : data && summary ? (
        <>
          <Label weight="700">{summary.title}</Label>
          <Label muted>{summary.detail}</Label>
          {((data.paidActive && (data.paidUntil || data.gumroadEndsAt)) ||
            data.trialActive) && (
            <Label size={12} muted>
              {data.paidActive && (data.paidUntil || data.gumroadEndsAt)
                ? `Access until ${new Date((data.paidUntil || data.gumroadEndsAt)!).toLocaleDateString()}`
                : `Trial ends ${new Date(data.trialEndsAt).toLocaleDateString()}`}
            </Label>
          )}
        </>
      ) : error ? (
        <>
          <Label>
            Subscription status couldn’t be checked. Your last purchase has not
            been changed.
          </Label>
          <Button
            title="Check again"
            loading={isFetching}
            variant="secondary"
            onPress={() => void refetch()}
          />
        </>
      ) : (
        <Skeleton />
      )}
      <Button
        title="View subscription"
        variant="secondary"
        onPress={() => router.push("/subscription")}
      />
    </Card>
  );
}
