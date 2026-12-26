import { useState } from "react";
import { Pressable } from "react-native";
import { router } from "expo-router";
import {
  Screen,
  Card,
  Label,
  SearchInput,
  SectionHeader,
  EmptyState,
  Row,
} from "../components/ui";
import { useData } from "../hooks/useData";
import { money, invoiceTotal } from "../utils/finance";
export default function Search() {
  const { data } = useData();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = (s: string) => Boolean(q) && s.toLowerCase().includes(q);
  const invoices =
    data?.invoices.filter((i) =>
      matches(
        `${i.number} ${data.clients.find((c) => c.id === i.clientId)?.company} ${invoiceTotal(i)}`,
      ),
    ) || [];
  const clients =
    data?.clients.filter((c) => matches(`${c.name} ${c.company} ${c.email}`)) ||
    [];
  const payments =
    data?.payments.filter((p) =>
      matches(
        `${p.amount} ${p.reference} ${data.invoices.find((i) => i.id === p.invoiceId)?.number}`,
      ),
    ) || [];
  const expenses =
    data?.expenses.filter((e) =>
      matches(`${e.title} ${e.vendor} ${e.amount}`),
    ) || [];
  const count =
    invoices.length + clients.length + payments.length + expenses.length;
  return (
    <Screen
      title="Search workspace"
      subtitle="Everything, one search away."
      back
    >
      <SearchInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search invoices, clients, payments and expenses…"
      />
      {!count ? (
        <EmptyState
          title={q ? "No matches found" : "What are you looking for?"}
          description={
            q
              ? "Try a client name, invoice number or amount."
              : "Start typing to search your workspace."
          }
        />
      ) : (
        <>
          {invoices.length > 0 && (
            <Card>
              <SectionHeader title={`Invoices · ${invoices.length}`} />
              {invoices.map((i) => (
                <Pressable
                  key={i.id}
                  onPress={() => router.push(`/invoice/${i.id}`)}
                  style={{ paddingVertical: 12 }}
                >
                  <Row style={{ justifyContent: "space-between" }}>
                    <Label>
                      {i.number} ·{" "}
                      {data?.clients.find((c) => c.id === i.clientId)?.company}
                    </Label>
                    <Label>{money(invoiceTotal(i), i.currency)}</Label>
                  </Row>
                </Pressable>
              ))}
            </Card>
          )}
          {clients.length > 0 && (
            <Card>
              <SectionHeader title={`Clients · ${clients.length}`} />
              {clients.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => router.push(`/client/${c.id}`)}
                  style={{ paddingVertical: 12 }}
                >
                  <Label>
                    {c.company} · {c.name}
                  </Label>
                </Pressable>
              ))}
            </Card>
          )}
          {payments.length > 0 && (
            <Card>
              <SectionHeader title={`Payments · ${payments.length}`} />
              {payments.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => router.push(`/invoice/${p.invoiceId}`)}
                  style={{ paddingVertical: 12 }}
                >
                  <Label>
                    {p.reference || "Payment"} ·{" "}
                    {money(
                      p.amount,
                      data?.invoices.find((i) => i.id === p.invoiceId)
                        ?.currency,
                    )}
                  </Label>
                </Pressable>
              ))}
            </Card>
          )}
          {expenses.length > 0 && (
            <Card>
              <SectionHeader title={`Expenses · ${expenses.length}`} />
              {expenses.map((e) => (
                <Pressable
                  key={e.id}
                  onPress={() => router.push(`/expense/${e.id}`)}
                  style={{ paddingVertical: 12 }}
                >
                  <Label>
                    {e.title} · {money(e.amount, data?.business?.currency)}
                  </Label>
                </Pressable>
              ))}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}
