import { useState } from "react";
import { FlatList, Pressable, View, useWindowDimensions } from "react-native";
import { Plus, ArrowUpRight, Mail, UsersRound } from "@/src/components/icons";
import { router } from "expo-router";
import { useData } from "../../hooks/useData";
import { useTheme } from "../../theme";
import {
  Screen,
  Card,
  Label,
  Row,
  Button,
  Avatar,
  Badge,
  SearchInput,
  EmptyState,
  Skeleton,
  ErrorState,
} from "../../components/ui";
import { IconTile } from "../../components/Brand";
import { clientMetrics, money } from "../../utils/finance";
export default function Clients() {
  const { data, isPending, error, refetch } = useData();
  const { colors: c } = useTheme();
  const { width } = useWindowDimensions();
  const [search, setSearch] = useState("");
  const columns = width >= 1200 ? 3 : width >= 700 ? 2 : 1;
  const clients =
    data?.clients.filter((c) =>
      `${c.name} ${c.company} ${c.email}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ) || [];
  return (
    <Screen
      title="Good company."
      subtitle="The people behind your best work."
      action={
        <Button
          title="Add client"
          icon={Plus}
          onPress={() => router.push("/client/new")}
        />
      }
    >
      <Card
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          padding: 20,
        }}
      >
        <IconTile icon={UsersRound} tone="lime" size={48} />
        <View style={{ flex: 1, gap: 3 }}>
          <Label size={17} weight="600">
            Your client circle
          </Label>
          <Label muted size={12}>
            {data?.clients.length || 0} relationships, all in one place.
          </Label>
        </View>
        <Label size={32} weight="500">
          {String(data?.clients.length || 0).padStart(2, "0")}
        </Label>
      </Card>
      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder="Find a name, company or email…"
      />
      {isPending ? (
        <Skeleton />
      ) : error ? (
        <ErrorState retry={() => void refetch()} />
      ) : clients.length ? (
        <FlatList
          key={columns}
          data={clients}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? { gap: 16 } : undefined}
          contentContainerStyle={{ gap: 16 }}
          keyExtractor={(c) => c.id}
          scrollEnabled={false}
          renderItem={({ item, index }) => {
            const m = clientMetrics(
              item,
              data!.invoices.filter(
                (i) => i.currency === data!.business?.currency,
              ),
              data!.payments,
            );
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${item.company}`}
                onPress={() => router.push(`/client/${item.id}`)}
                style={({ pressed }) => ({
                  flex: 1,
                  maxWidth: columns === 1 ? "100%" : `${100 / columns}%`,
                  backgroundColor: pressed ? c.raised : c.surface,
                  borderWidth: 1,
                  borderColor: c.border,
                  borderRadius: 24,
                  padding: 21,
                  gap: 17,
                })}
              >
                <Row style={{ justifyContent: "space-between" }}>
                  <Avatar
                    name={item.company || item.name}
                    index={index}
                    size={48}
                  />
                  <Badge status={m.risk} />
                </Row>
                <View style={{ gap: 3 }}>
                  <Label size={19} weight="600">
                    {item.company || item.name}
                  </Label>
                  <Label muted size={12}>
                    {item.name}
                  </Label>
                </View>
                <Row style={{ gap: 6 }}>
                  <Mail size={13} color={c.secondary} />
                  <Label muted size={11} style={{ flex: 1 }}>
                    {item.email}
                  </Label>
                  <ArrowUpRight size={17} color={c.primary} />
                </Row>
                <View style={{ height: 1, backgroundColor: c.border }} />
                <Row style={{ justifyContent: "space-between" }}>
                  <View style={{ gap: 5 }}>
                    <Label muted size={10}>
                      PAID · {data!.business?.currency}
                    </Label>
                    <Label size={17} weight="600">
                      {money(m.received, data!.business?.currency)}
                    </Label>
                  </View>
                  <View style={{ gap: 5, alignItems: "flex-end" }}>
                    <Label muted size={10}>
                      OUTSTANDING
                    </Label>
                    <Label size={17} weight="600">
                      {money(m.outstanding, data!.business?.currency)}
                    </Label>
                  </View>
                </Row>
              </Pressable>
            );
          }}
        />
      ) : (
        <Card>
          <EmptyState
            title="Meet your next client"
            description="Add a client and turn great relationships into great work."
            action="Add client"
            onAction={() => router.push("/client/new")}
          />
        </Card>
      )}
    </Screen>
  );
}
