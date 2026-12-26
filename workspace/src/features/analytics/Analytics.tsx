import { useState } from "react";
import { View } from "react-native";
import {
  startOfMonth,
  endOfMonth,
  subMonths,
  startOfYear,
  parseISO,
  format,
  isValid,
} from "date-fns";
import {
  Screen,
  Card,
  Label,
  Row,
  Chips,
  Input,
  SectionHeader,
  Avatar,
  Badge,
  Skeleton,
  ErrorState,
} from "../../components/ui";
import { RevenueChart } from "../../components/Chart";
import { useData } from "../../hooks/useData";
import {
  averagePaymentTime,
  balance,
  collectible,
  invoiceTotal,
  money,
  status,
  clientMetrics,
} from "../../utils/finance";
import { useTheme } from "../../theme";
export default function Analytics() {
  const { data, isPending, error, refetch } = useData();
  const { colors: c } = useTheme();
  const [period, setPeriod] = useState("This month");
  const [from, setFrom] = useState(
    format(startOfMonth(new Date()), "yyyy-MM-dd"),
  );
  const [to, setTo] = useState(format(new Date(), "yyyy-MM-dd"));
  if (isPending)
    return (
      <Screen title="Analytics">
        <Skeleton />
      </Screen>
    );
  if (error || !data)
    return (
      <Screen title="Analytics">
        <ErrorState retry={() => void refetch()} />
      </Screen>
    );
  const now = new Date();
  let start =
    period === "This month"
      ? startOfMonth(now)
      : period === "Last month"
        ? startOfMonth(subMonths(now, 1))
        : period === "3 months"
          ? startOfMonth(subMonths(now, 2))
          : period === "6 months"
            ? startOfMonth(subMonths(now, 5))
            : startOfYear(now);
  let end = period === "Last month" ? endOfMonth(subMonths(now, 1)) : now;
  const validRange =
    isValid(parseISO(from)) && isValid(parseISO(to)) && from <= to;
  if (period === "Custom" && validRange) {
    start = parseISO(from);
    end = parseISO(to);
  }
  const within = (s: string) =>
    s >= format(start, "yyyy-MM-dd") && s <= format(end, "yyyy-MM-dd");
  const currency = data.business?.currency;
  const invoices = data.invoices.filter(
    (i) => i.currency === currency && collectible(i),
  );
  const periodInvoices = invoices.filter((i) => within(i.issueDate));
  const payments = data.payments.filter(
    (p) => within(p.date) && invoices.some((i) => i.id === p.invoiceId),
  );
  const revenue = payments.reduce((s, p) => s + p.amount, 0);
  const expenses = data.expenses
    .filter((e) => within(e.date))
    .reduce((s, e) => s + e.amount, 0);
  const avg = periodInvoices.length
    ? periodInvoices.reduce((s, i) => s + invoiceTotal(i), 0) /
      periodInvoices.length
    : 0;
  const top = data.clients
    .map((client) => {
      const received = payments
        .filter((p) =>
          invoices.some(
            (i) => i.id === p.invoiceId && i.clientId === client.id,
          ),
        )
        .reduce((s, p) => s + p.amount, 0);
      return {
        client,
        received,
        metrics: clientMetrics(client, invoices, data.payments),
      };
    })
    .sort((a, b) => b.received - a.received);
  const points = Array.from({ length: 6 }, (_, idx) => {
    const d = subMonths(now, 5 - idx);
    const prefix = format(d, "yyyy-MM");
    return {
      label: format(d, "MMM"),
      value: data.payments
        .filter(
          (p) =>
            p.date.startsWith(prefix) &&
            invoices.some((i) => i.id === p.invoiceId),
        )
        .reduce((s, p) => s + p.amount, 0),
      expense: data.expenses
        .filter((e) => e.date.startsWith(prefix))
        .reduce((s, e) => s + e.amount, 0),
      count: invoices.filter((i) => i.issueDate.startsWith(prefix)).length,
    };
  });
  const distributions = [
    "Paid",
    "Sent",
    "Viewed",
    "Partially Paid",
    "Overdue",
  ].map((s) => ({
    name: s,
    count: periodInvoices.filter((i) => status(i, data.payments) === s).length,
  }));
  const averageDays = averagePaymentTime(invoices, data.payments);
  return (
    <Screen title="Analytics" subtitle="A clearer picture of your business.">
      <Chips
        options={[
          "This month",
          "Last month",
          "3 months",
          "6 months",
          "Year",
          "Custom",
        ]}
        value={period}
        onChange={setPeriod}
      />
      {period === "Custom" && (
        <Card>
          <Row>
            <Input
              label="From · YYYY-MM-DD"
              value={from}
              onChangeText={setFrom}
            />
            <Input label="To · YYYY-MM-DD" value={to} onChangeText={setTo} />
          </Row>
          {!validRange && (
            <Label color={c.danger}>Enter a valid date range.</Label>
          )}
        </Card>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
        {[
          ["Revenue", revenue],
          ["Expenses", expenses],
          ["Net income", revenue - expenses],
          ["Average invoice", avg],
          [
            "Outstanding",
            periodInvoices.reduce((s, i) => s + balance(i, data.payments), 0),
          ],
          [
            "Overdue",
            periodInvoices
              .filter((i) => status(i, data.payments) === "Overdue")
              .reduce((s, i) => s + balance(i, data.payments), 0),
          ],
        ].map(([l, v]) => (
          <Card key={l} style={{ flex: 1, minWidth: 155 }}>
            <Label muted size={12}>
              {l}
            </Label>
            <Label size={26} weight="600">
              {money(Number(v), currency)}
            </Label>
          </Card>
        ))}
      </View>
      <Card>
        <SectionHeader
          title="Revenue vs. expenses"
          subtitle="Rolling six months · cash basis"
        />
        <Row>
          <Label color={c.primary} size={11}>
            ● Revenue
          </Label>
          <Label color={c.warning} size={11}>
            — Expenses
          </Label>
        </Row>
        <RevenueChart
          values={points.map((p) => p.value)}
          expenses={points.map((p) => p.expense)}
          labels={points.map((p) => p.label)}
          currency={currency || "INR"}
        />
      </Card>
      <Card>
        <SectionHeader
          title="Payment status"
          subtitle="Invoices issued during the selected period"
        />
        {distributions.map((d, index) => (
          <View key={d.name} style={{ gap: 7 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <Badge status={d.name} />
              <Label size={12}>{d.count} invoices</Label>
            </Row>
            <View
              style={{ height: 6, backgroundColor: c.raised, borderRadius: 5 }}
            >
              <View
                style={{
                  height: 6,
                  borderRadius: 5,
                  width: `${periodInvoices.length ? (d.count / periodInvoices.length) * 100 : 0}%`,
                  backgroundColor:
                    d.name === "Overdue"
                      ? c.danger
                      : d.name === "Paid"
                        ? c.success
                        : c.primary,
                }}
              />
            </View>
          </View>
        ))}
      </Card>
      <Card>
        <SectionHeader
          title="Top clients"
          subtitle="Payments received in the selected period"
        />
        {top.slice(0, 5).map((t, index) => (
          <Row key={t.client.id}>
            <Avatar name={t.client.company} index={index} />
            <View style={{ flex: 1, gap: 4 }}>
              <Label weight="600">{t.client.company}</Label>
              <Label muted size={11}>
                {t.metrics.count} invoices ·{" "}
                {money(t.metrics.outstanding, currency)} outstanding
              </Label>
            </View>
            <View style={{ alignItems: "flex-end", gap: 3 }}>
              <Label weight="600">{money(t.received, currency)}</Label>
              <Label muted size={11}>
                {revenue ? ((t.received / revenue) * 100).toFixed(1) : 0}% of
                revenue
              </Label>
            </View>
          </Row>
        ))}
      </Card>
      <Card>
        <SectionHeader title="Monthly invoices" subtitle="Rolling six months" />
        <Row
          style={{
            alignItems: "flex-end",
            height: 140,
            justifyContent: "space-around",
          }}
        >
          {points.map((p) => (
            <View
              key={p.label}
              style={{ flex: 1, alignItems: "center", gap: 6 }}
            >
              <Label size={11} muted>
                {p.count}
              </Label>
              <View
                style={{
                  height: Math.max(
                    4,
                    (p.count / Math.max(...points.map((p) => p.count), 1)) * 90,
                  ),
                  width: "45%",
                  backgroundColor: c.primary,
                  borderRadius: 5,
                }}
              />
              <Label muted size={11}>
                {p.label}
              </Label>
            </View>
          ))}
        </Row>
      </Card>
      <Card>
        <SectionHeader title="Business insights" />
        <Label>
          •{" "}
          {money(
            invoices.reduce((s, i) => s + balance(i, data.payments), 0),
            currency,
          )}{" "}
          is currently outstanding.
        </Label>
        <Label>
          • {top[0]?.client.company || "Your next client"} is your highest-value
          client for this period.
        </Label>
        <Label>
          • Average client payment time is {averageDays} days across settled
          invoices (all time).
        </Label>
        <Label muted size={11}>
          All figures use {currency}. Other currencies are kept separate.
          Revenue and net income are cash-basis management metrics.
        </Label>
      </Card>
    </Screen>
  );
}
