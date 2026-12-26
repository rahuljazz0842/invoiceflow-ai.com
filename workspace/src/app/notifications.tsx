import { Pressable, View } from "react-native";
import { Bell, CheckCheck } from "@/src/components/icons";
import {
  Screen,
  Card,
  Label,
  Row,
  Button,
  EmptyState,
  Skeleton,
} from "../components/ui";
import { useData, useAction } from "../hooks/useData";
import { saveEntity } from "../services/repository";
import { useTheme } from "../theme";
import { date } from "../utils/finance";
import type { Notice } from "../types";
export default function Notifications() {
  const { data, isPending } = useData();
  const { colors: c } = useTheme();
  const save = useAction(
    (n: Notice) => saveEntity("notifications", n),
    "Notification updated",
  );
  const all = useAction(async () => {
    for (const n of data?.notifications || [])
      if (!n.read) await saveEntity("notifications", { ...n, read: true });
  }, "All notifications marked read");
  return (
    <Screen
      title="Notifications"
      subtitle="The latest in your business."
      back
      action={
        <Button
          title="Mark all read"
          variant="secondary"
          icon={CheckCheck}
          onPress={() => all.mutate()}
          loading={all.isPending}
        />
      }
    >
      {isPending ? (
        <Skeleton />
      ) : (
        <Card>
          {data?.notifications.length ? (
            data.notifications.map((n) => (
              <Pressable
                key={n.id}
                accessibilityRole="button"
                accessibilityLabel={`${n.title}, ${n.read ? "read" : "unread"}. Toggle read status`}
                onPress={() => save.mutate({ ...n, read: !n.read })}
                style={{
                  paddingVertical: 16,
                  borderBottomWidth: 1,
                  borderColor: c.border,
                }}
              >
                <Row>
                  <View
                    style={{
                      padding: 10,
                      borderRadius: 12,
                      backgroundColor: n.read ? c.raised : c.primarySoft,
                    }}
                  >
                    <Bell size={18} color={n.read ? c.secondary : c.primary} />
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Label weight={n.read ? "400" : "600"}>{n.title}</Label>
                    <Label muted size={12}>
                      {n.description}
                    </Label>
                    <Label muted size={10}>
                      {date(n.date)} · {n.read ? "Read" : "Unread"}
                    </Label>
                  </View>
                  {!n.read && (
                    <View
                      style={{
                        height: 6,
                        width: 6,
                        borderRadius: 3,
                        backgroundColor: c.primary,
                      }}
                    />
                  )}
                </Row>
              </Pressable>
            ))
          ) : (
            <EmptyState
              title="You’re all caught up"
              description="New notifications will appear here."
            />
          )}
        </Card>
      )}
    </Screen>
  );
}
