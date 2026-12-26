import { useState } from "react";
import { View, Pressable, FlatList } from "react-native";
import { router } from "expo-router";
import { Download, ArrowDownLeft } from "@/src/components/icons";
import {
  Screen,
  Card,
  Label,
  Row,
  Button,
  SearchInput,
  Badge,
  EmptyState,
  Skeleton,
  ErrorState,
} from "../../components/ui";
import { useData } from "../../hooks/useData";
import { useTheme } from "../../theme";
import { money, date } from "../../utils/finance";
import { exportCSV } from "../../services/documents";
import { usePreferences } from "../../store/preferences";
export default function Payments() {
  const { data, isPending, error, refetch } = useData();
  const [search, setSearch] = useState("");
  const { colors: c } = useTheme();
  const notify = usePreferences((s) => s.notify);
  const payments =
    data?.payments
      .filter((p) => {
        const i = data.invoices.find((i) => i.id === p.invoiceId);
        return `${p.reference} ${i?.number} ${data.clients.find((c) => c.id === i?.clientId)?.company}`
          .toLowerCase()
          .includes(search.toLowerCase());
      })
      .sort((a, b) => b.date.localeCompare(a.date)) || [];
  return (
    <Screen
      title="Payments"
      subtitle="Every payment, clearly recorded."
      back
      action={
        <Button
          title="Export CSV"
          icon={Download}
          variant="secondary"
          onPress={() => {
            void exportCSV(
              "payments",
              payments.map((p) => ({
                ...p,
                currency: data?.invoices.find((i) => i.id === p.invoiceId)
                  ?.currency,
              })),
            ).catch(() => notify("Unable to export payments."));
          }}
        />
      }
    >
      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search payment reference, client or invoice…"
      />
      {isPending ? (
        <Skeleton />
      ) : error ? (
        <ErrorState retry={() => void refetch()} />
      ) : (
        <Card>
          {payments.length ? (
            <FlatList
              scrollEnabled={false}
              data={payments}
              keyExtractor={(p) => p.id}
              renderItem={({ item: p }) => {
                const i = data!.invoices.find((i) => i.id === p.invoiceId);
                return (
                  <Pressable
                    onPress={() => router.push(`/invoice/${p.invoiceId}`)}
                    style={{
                      paddingVertical: 15,
                      borderBottomWidth: 1,
                      borderColor: c.border,
                    }}
                  >
                    <Row>
                      <View
                        style={{
                          padding: 10,
                          backgroundColor: c.successSoft,
                          borderRadius: 11,
                        }}
                      >
                        <ArrowDownLeft size={18} color={c.success} />
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Label weight="600">
                          {
                            data!.clients.find((c) => c.id === i?.clientId)
                              ?.company
                          }
                        </Label>
                        <Label muted size={11}>
                          {i?.number} · {date(p.date)}
                        </Label>
                        <Label muted size={10}>
                          {p.method} · {p.reference || p.id.slice(0, 8)}
                        </Label>
                      </View>
                      <View style={{ alignItems: "flex-end", gap: 6 }}>
                        <Label weight="600">
                          {money(p.amount, i?.currency)}
                        </Label>
                        <Badge status="Recorded" />
                      </View>
                    </Row>
                  </Pressable>
                );
              }}
            />
          ) : (
            <EmptyState
              title="No payments yet"
              description="Open an invoice and choose Record payment."
              action="View invoices"
              onAction={() => router.push("/invoices")}
            />
          )}
        </Card>
      )}
    </Screen>
  );
}
