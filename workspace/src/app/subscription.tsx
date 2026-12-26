import { Linking } from "react-native";
import { Screen, Card, Label, Button, Skeleton } from "../components/ui";
import { useSubscription } from "../hooks/useSubscription";
import { subscriptionSummary } from "../utils/subscription";
import { brand } from "../constants/brand";

export default function Subscription() {
  const status = useSubscription();
  const summary = status.data && subscriptionSummary(status.data);

  return (
    <Screen title="Subscription" subtitle="Your InvoiceFlow account access" back>
      <Card>
        {summary ? (
          <>
            <Label size={20} weight="700">{summary.title}</Label>
            <Label muted>{summary.detail}</Label>
          </>
        ) : status.error ? (
          <Label>We couldn’t check your access. Try refreshing.</Label>
        ) : (
          <Skeleton />
        )}
        <Button
          title="Refresh access"
          variant="secondary"
          loading={status.isFetching}
          onPress={() => void status.refetch()}
        />
        <Button
          title="Contact support"
          variant="ghost"
          onPress={() => void Linking.openURL("mailto:" + brand.support)}
        />
      </Card>
    </Screen>
  );
}
