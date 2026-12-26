import { router } from "expo-router";
import { Screen, EmptyState } from "../components/ui";
export default function NotFound() {
  return (
    <Screen title="Page not found">
      <EmptyState
        title="This page isn’t available"
        action="Back to overview"
        onAction={() => router.replace("/")}
      />
    </Screen>
  );
}
