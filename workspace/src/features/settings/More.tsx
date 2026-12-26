import { IconTile } from "../../components/Brand";
import { SubscriptionCard } from "../subscriptions/SubscriptionCard";
import { View, Pressable } from "react-native";
import { router } from "expo-router";
import {
  ArrowUpRight,
  CreditCard,
  Receipt,
  Bell,
  Settings,
  Search,
  ChevronRight,
  BookOpen,
} from "@/src/components/icons";
import { Screen, Card, Label, Row, Avatar, Button } from "../../components/ui";
import { useTheme } from "../../theme";
import { useData } from "../../hooks/useData";
import { useQuery } from "@tanstack/react-query";
import { adminProfile } from "../../services/admin";
import { firebaseAuth } from "../../lib/firebase";
export default function More() {
  const { colors: c } = useTheme();
  const { data } = useData();
  const admin = useQuery({
    queryKey: ["admin-profile"],
    queryFn: adminProfile,
    enabled: Boolean(firebaseAuth.currentUser?.emailVerified),
    retry: false,
  });
  return (
    <Screen
      title="Your workspace"
      subtitle="Everything you need to keep business moving."
    >
      <Card>
        <Row>
          <Avatar name={data?.business?.name || "Business"} size={52} />
          <View>
            <Label size={19} weight="700">
              {data?.business?.name || "Your business"}
            </Label>
            <Label muted size={12}>
              {data?.business?.email || "Set up your business in Settings"}
            </Label>
          </View>
        </Row>
      </Card>
      <SubscriptionCard />
      {admin.data?.admin && (
        <Button
          title="Open admin panel"
          onPress={() => router.push("/admin")}
        />
      )}
      <Button
        title="Announcements"
        variant="secondary"
        onPress={() => router.push("/announcements")}
      />
      <Card>
        {[
          {
            title: "Payment recovery",
            detail: "Follow up and get paid faster",
            icon: ArrowUpRight,
            path: "/recovery",
          },
          {
            title: "Payments",
            detail: "Your complete payment history",
            icon: CreditCard,
            path: "/payments",
          },
          {
            title: "Expenses",
            detail: "Track your business spending",
            icon: Receipt,
            path: "/expenses",
          },
          {
            title: "Notifications",
            detail: "Stay in the loop",
            icon: Bell,
            path: "/notifications",
          },
          {
            title: "Search workspace",
            detail: "Find invoices, clients and more",
            icon: Search,
            path: "/search",
          },
          {
            title: "Settings",
            detail: "Business, appearance and exports",
            icon: Settings,
            path: "/settings",
          },
          {
            title: "Help & information",
            detail: "Documentation and legal information",
            icon: BookOpen,
            path: "/help",
          },
        ].map((item) => (
          <Pressable
            key={item.path}
            accessibilityRole="button"
            onPress={() => router.push(item.path as "/settings")}
            style={{
              paddingVertical: 14,
              borderBottomWidth: 1,
              borderColor: c.border,
            }}
          >
            <Row>
              <IconTile icon={item.icon} size={43} />
              <View style={{ flex: 1, gap: 4 }}>
                <Label weight="600">{item.title}</Label>
                <Label muted size={12}>
                  {item.detail}
                </Label>
              </View>
              <ChevronRight size={17} color={c.secondary} />
            </Row>
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}
