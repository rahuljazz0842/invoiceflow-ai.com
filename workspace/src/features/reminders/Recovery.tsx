import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { BellRing, Settings2 } from "@/src/components/icons";
import { startOfMonth, parseISO } from "date-fns";
import {
  Screen,
  Card,
  Label,
  Row,
  Button,
  Badge,
  Avatar,
  Chips,
  EmptyState,
  Skeleton,
  ErrorState,
} from "../../components/ui";
import { useData } from "../../hooks/useData";
import {
  balance,
  daysLate,
  collectible,
  money,
  recoveryBucket,
  date,
} from "../../utils/finance";
import { useTheme } from "../../theme";
export default function Recovery() {
  const { data, isPending, error, refetch } = useData();
  const { colors: c } = useTheme();
  const [bucket, setBucket] = useState("All");
  if (isPending)
    return (
      <Screen title="Payment recovery" back>
        <Skeleton />
      </Screen>
    );
  if (error || !data)
    return (
      <Screen title="Payment recovery" back>
        <ErrorState retry={() => void refetch()} />
      </Screen>
    );
  const currency = data.business?.currency;
  const invoices = data.invoices.filter(
    (i) =>
      i.currency === currency &&
      collectible(i) &&
      balance(i, data.payments) > 0,
  );
  const late = invoices.filter((i) => daysLate(i) > 0);
  const total = late.reduce((s, i) => s + balance(i, data.payments), 0);
  const average = late.length
    ? Math.round(late.reduce((s, i) => s + daysLate(i), 0) / late.length)
    : 0;
  const recovered = data.payments
    .filter(
      (p) =>
        parseISO(p.date) >= startOfMonth(new Date()) &&
        data.invoices.some(
          (i) =>
            i.id === p.invoiceId &&
            i.currency === currency &&
            p.date > i.dueDate,
        ),
    )
    .reduce((s, p) => s + p.amount, 0);
  const list = invoices
    .filter(
      (i) =>
        recoveryBucket(i) && (bucket === "All" || recoveryBucket(i) === bucket),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return (
    <Screen
      title="Payment recovery"
      subtitle="Thoughtful follow-ups. Healthier cash flow."
      back
      action={
        <Button
          title="Reminder settings"
          icon={Settings2}
          variant="secondary"
          onPress={() => router.push("/reminder-settings")}
        />
      }
    >
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
        {[
          ["Total overdue", money(total, currency)],
          ["Invoices overdue", String(late.length)],
          ["Average days overdue", `${average} days`],
          ["Recovered this month", money(recovered, currency)],
        ].map(([l, v]) => (
          <Card key={l} style={{ flex: 1, minWidth: 145 }}>
            <Label muted size={11}>
              {l}
            </Label>
            <Label
              size={25}
              weight="600"
              color={l === "Total overdue" ? c.danger : c.text}
            >
              {v}
            </Label>
          </Card>
        ))}
      </View>
      <Chips
        options={[
          "All",
          "Due soon",
          "Due today",
          "Recently overdue",
          "High priority",
          "Critical",
        ]}
        value={bucket}
        onChange={setBucket}
      />
      {list.length ? (
        list.map((i, index) => {
          const client = data.clients.find((c) => c.id === i.clientId);
          const reminders = data.reminders
            .filter((r) => r.invoiceId === i.id)
            .sort((a, b) => b.date.localeCompare(a.date));
          return (
            <Card key={i.id}>
              <Row style={{ justifyContent: "space-between" }}>
                <Row>
                  <Avatar name={client?.company || "Client"} index={index} />
                  <View>
                    <Label weight="600">{client?.company}</Label>
                    <Label size={12} muted>
                      {i.number} · Due {date(i.dueDate, "dd MMM")}
                    </Label>
                  </View>
                </Row>
                <Badge status={recoveryBucket(i) || "Due soon"} />
              </Row>
              <Row
                style={{ justifyContent: "space-between", flexWrap: "wrap" }}
              >
                <View style={{ gap: 5 }}>
                  <Label size={25} weight="600">
                    {money(balance(i, data.payments), i.currency)}
                  </Label>
                  <Label size={12} color={daysLate(i) ? c.danger : c.secondary}>
                    {daysLate(i)
                      ? `${daysLate(i)} days overdue`
                      : "Coming up soon"}{" "}
                    ·{" "}
                    {reminders.length
                      ? `Last reminder ${date(reminders[0].date, "dd MMM")} (${reminders[0].status})`
                      : "No reminders yet"}
                  </Label>
                </View>
                <Button
                  title="Review & send reminder"
                  icon={BellRing}
                  variant="secondary"
                  onPress={() => router.push(`/invoice/${i.id}`)}
                />
              </Row>
            </Card>
          );
        })
      ) : (
        <Card>
          <EmptyState
            title="All clear"
            description="No invoices in this recovery category."
          />
        </Card>
      )}
      <Label muted size={11}>
        Due soon: next 3 days · Recently overdue: 1–7 days · High priority: 8–30
        days · Critical: over 30 days
      </Label>
    </Screen>
  );
}
