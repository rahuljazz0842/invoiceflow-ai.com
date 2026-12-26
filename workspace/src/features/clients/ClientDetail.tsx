import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Pencil } from "@/src/components/icons";
import {
  Screen,
  Card,
  Label,
  Row,
  Avatar,
  Badge,
  Button,
  SectionHeader,
  Skeleton,
  EmptyState,
} from "../../components/ui";
import { InvoiceRow } from "../../components/InvoiceRow";
import { useData } from "../../hooks/useData";
import { clientMetrics, money, date } from "../../utils/finance";
export default function ClientDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending } = useData();
  if (isPending)
    return (
      <Screen title="Client">
        <Skeleton />
      </Screen>
    );
  const client = data?.clients.find((c) => c.id === id);
  if (!data || !client)
    return (
      <Screen title="Client not found" back>
        <EmptyState />
      </Screen>
    );
  const currency = data.business?.currency;
  const invoices = data.invoices.filter((i) => i.clientId === id);
  const m = clientMetrics(
    client,
    invoices.filter((i) => i.currency === currency),
    data.payments,
  );
  const payments = data.payments.filter((p) =>
    invoices.some((i) => i.id === p.invoiceId),
  );
  return (
    <Screen
      title={client.company}
      subtitle={client.name}
      back
      action={
        <Button
          title="Edit client"
          variant="secondary"
          icon={Pencil}
          onPress={() => router.push(`/client/edit?id=${id}`)}
        />
      }
    >
      <Card>
        <Row>
          <Avatar name={client.company} size={56} />
          <View style={{ gap: 6 }}>
            <Label size={20} weight="700">
              {client.company}
            </Label>
            <Badge status={m.risk} />
          </View>
        </Row>
        <Label muted size={11}>
          Internal payment behavior heuristic, not a financial credit score.
          Based on delays, overdue frequency and unpaid balances.
        </Label>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 24 }}>
          {[
            ["Total billed", m.billed],
            ["Total paid", m.received],
            ["Outstanding", m.outstanding],
            ["Overdue", m.overdue],
          ].map(([l, v]) => (
            <View key={l} style={{ minWidth: 120, gap: 6 }}>
              <Label muted size={12}>
                {l} · {currency}
              </Label>
              <Label size={22} weight="600">
                {money(Number(v), currency)}
              </Label>
            </View>
          ))}
        </View>
        <Label muted>Average payment time: {m.averageDays} days</Label>
      </Card>
      <Card>
        <SectionHeader title="Contact details" />
        {[
          client.email,
          client.phone,
          client.address,
          client.country,
          client.taxNumber ? `Tax ID: ${client.taxNumber}` : "",
          client.notes,
        ]
          .filter(Boolean)
          .map((s, index) => (
            <Label key={index}>{s}</Label>
          ))}
      </Card>
      <Card>
        <SectionHeader
          title="Invoices"
          action="Create invoice"
          onAction={() => router.push("/invoice/new")}
        />
        {invoices.length ? (
          invoices.map((i) => <InvoiceRow key={i.id} invoice={i} data={data} />)
        ) : (
          <EmptyState
            title="No invoices yet"
            action="Create invoice"
            onAction={() => router.push("/invoice/new")}
          />
        )}
      </Card>
      <Card>
        <SectionHeader title="Payment history" />
        {payments.length ? (
          payments.map((p) => (
            <Row key={p.id} style={{ justifyContent: "space-between" }}>
              <View>
                <Label>
                  {invoices.find((i) => i.id === p.invoiceId)?.number}
                </Label>
                <Label muted size={12}>
                  {date(p.date)} · {p.method}
                </Label>
              </View>
              <Label weight="600">
                {money(
                  p.amount,
                  invoices.find((i) => i.id === p.invoiceId)?.currency,
                )}
              </Label>
            </Row>
          ))
        ) : (
          <Label muted>No payments recorded yet.</Label>
        )}
      </Card>
    </Screen>
  );
}
