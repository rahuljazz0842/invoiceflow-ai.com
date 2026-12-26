import { IconTile } from "../../components/Brand";
import { useState } from "react";
import { FlatList, View } from "react-native";
import { Plus, Wallet, CircleCheck } from "@/src/components/icons";
import { router } from "expo-router";
import {
  Screen,
  Card,
  Row,
  Label,
  Button,
  SearchInput,
  Chips,
  EmptyState,
  Skeleton,
  ErrorState,
} from "../../components/ui";
import { InvoiceRow } from "../../components/InvoiceRow";
import { useData } from "../../hooks/useData";
import {
  balance,
  collectible,
  money,
  paid,
  invoiceTotal,
  status,
} from "../../utils/finance";
export default function InvoiceList() {
  const { data, isPending, error, refetch } = useData();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const list =
    data?.invoices.filter(
      (i) =>
        (filter === "All" || status(i, data.payments) === filter) &&
        `${i.number} ${data.clients.find((c) => c.id === i.clientId)?.company} ${invoiceTotal(i)}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    ) || [];
  return (
    <Screen
      title="Invoices"
      subtitle="Your work, accounted for."
      action={
        <Button
          title="Create invoice"
          icon={Plus}
          onPress={() => router.push("/invoice/new")}
        />
      }
      onRefresh={() => void refetch()}
    >
      {data?.business && (
        <Row style={{ gap: 12 }}>
          {[
            {
              label: "Awaiting payment",
              icon: Wallet,
              value: data.invoices
                .filter(
                  (i) =>
                    collectible(i) && i.currency === data.business!.currency,
                )
                .reduce((sum, i) => sum + balance(i, data.payments), 0),
            },
            {
              label: "Collected · all time",
              icon: CircleCheck,
              value: data.invoices
                .filter(
                  (i) =>
                    collectible(i) && i.currency === data.business!.currency,
                )
                .reduce((sum, i) => sum + paid(i, data.payments), 0),
            },
          ].map((m) => (
            <Card key={m.label} style={{ flex: 1, padding: 17, gap: 12 }}>
              <IconTile icon={m.icon} size={34} />
              <View style={{ gap: 4 }}>
                <Label size={11} muted>
                  {m.label}
                </Label>
                <Label size={23} weight="500">
                  {money(m.value, data.business!.currency)}
                </Label>
              </View>
            </Card>
          ))}
        </Row>
      )}
      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search client, invoice number or amount…"
      />
      <Chips
        options={[
          "All",
          "Draft",
          "Sent",
          "Viewed",
          "Partially Paid",
          "Paid",
          "Overdue",
          "Cancelled",
        ]}
        value={filter}
        onChange={setFilter}
      />
      {isPending ? (
        <Skeleton />
      ) : error ? (
        <ErrorState retry={() => void refetch()} />
      ) : (
        <View>
          <Row style={{ justifyContent: "space-between", marginBottom: 14 }}>
            <Label size={12} weight="600">
              {filter === "All" ? "All invoices" : filter}
            </Label>
            <Label size={11} muted>
              {list.length} records
            </Label>
          </Row>
          {list.length ? (
            <FlatList
              scrollEnabled={false}
              data={list}
              keyExtractor={(i) => i.id}
              renderItem={({ item, index }) => (
                <InvoiceRow
                  invoice={item}
                  index={index}
                  data={data!}
                  standalone
                />
              )}
            />
          ) : (
            <EmptyState
              title={
                search || filter !== "All"
                  ? "No matching invoices"
                  : "No invoices yet"
              }
              description="Create an invoice and start tracking payments."
              action="Create invoice"
              onAction={() => router.push("/invoice/new")}
            />
          )}
        </View>
      )}
    </Screen>
  );
}
